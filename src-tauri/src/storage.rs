use crate::crypto::{decrypt_passwords, encrypt_passwords};
use crate::error::PasswordError;
use crate::password::Password;
use chrono::{DateTime, Utc};
use rand::rngs::OsRng;
use rand::RngCore;
use secrecy::SecretString;
use serde::{Deserialize, Serialize};
use std::fs::{self, File};
use std::io::{self, BufReader, BufWriter, Write};
use std::path::{Path, PathBuf};

const PASSWORDS_FILE: &str = "passwords.bin";
const SALT_LEN: usize = 16; // 128 bits
const NONCE_LEN: usize = 12; // 96 bits is standard for AES-GCM
const BACKUP_DIR: &str = "backups";
const BACKUP_KEEP: usize = 5;

const ARGON2_M_COST: u32 = 65536; // 64 MB
const ARGON2_T_COST: u32 = 3;
const ARGON2_P_COST: u32 = 1;

#[derive(Serialize, Deserialize)]
struct EncryptedPasswords {
    version: u32,
    timestamp: DateTime<Utc>,
    argon2_m_cost: u32,
    argon2_t_cost: u32,
    argon2_p_cost: u32,
    salt: Vec<u8>,
    nonce: Vec<u8>,
    encrypted_data: Vec<u8>,
}

fn get_passwords_path(base_dir: Option<&Path>) -> Result<PathBuf, PasswordError> {
    if let Some(dir) = base_dir {
        return Ok(dir.join(PASSWORDS_FILE));
    }

    #[cfg(debug_assertions)]
    {
        // Env var (unit tests / direct invocation)
        if let Ok(dir) = std::env::var("GERONA_DATA_DIR") {
            return Ok(PathBuf::from(dir).join(PASSWORDS_FILE));
        }
        // Lockfile written by the e2e test runner before starting the app.
        // Survives the WebDriver process isolation that strips env vars.
        let lockfile = Path::new("/tmp/gerona-e2e-testrun");
        if lockfile.exists() {
            if let Ok(dir) = fs::read_to_string(lockfile) {
                return Ok(PathBuf::from(dir.trim()).join(PASSWORDS_FILE));
            }
        }
    }

    let path = tauri::api::path::app_data_dir(&tauri::Config::default())
        .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "Failed to get app data dir"))?;
    Ok(path.join(PASSWORDS_FILE))
}

fn backup_passwords(passwords_path: &Path, backup_dir: &Path) -> Option<String> {
    if !passwords_path.exists() {
        return None;
    }

    if let Err(e) = fs::create_dir_all(backup_dir) {
        return Some(format!("Could not create backup directory: {e}"));
    }

    let timestamp = Utc::now().format("%Y%m%dT%H%M%S%.3fZ");
    let backup_path = backup_dir.join(format!("passwords.{timestamp}.bin.bak"));

    if let Err(e) = fs::copy(passwords_path, &backup_path) {
        return Some(format!("Could not write backup file: {e}"));
    }

    None
}

fn prune_backups(backup_dir: &Path) {
    let entries = match fs::read_dir(backup_dir) {
        Ok(e) => e,
        Err(e) => {
            log::warn!("Could not read backup directory for pruning: {e}");
            return;
        }
    };

    let mut backups: Vec<PathBuf> = entries
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| p.extension().and_then(|e| e.to_str()) == Some("bak"))
        .collect();

    backups.sort();

    for old_backup in backups.iter().take(backups.len().saturating_sub(BACKUP_KEEP)) {
        if let Err(e) = fs::remove_file(old_backup) {
            log::warn!("Could not prune old backup {old_backup:?}: {e}");
        }
    }
}

pub fn read_passwords(
    master_password: &SecretString,
    base_dir: Option<&Path>,
) -> Result<Vec<Password>, PasswordError> {
    let path = get_passwords_path(base_dir)?;
    if !path.exists() {
        return Ok(Vec::new());
    }

    let file = File::open(path)?;
    let reader = BufReader::new(file);
    let encrypted_passwords: EncryptedPasswords = rmp_serde::from_read(reader)?;

    decrypt_passwords(
        &encrypted_passwords.encrypted_data,
        master_password,
        &encrypted_passwords.salt,
        &encrypted_passwords.nonce,
        encrypted_passwords.argon2_m_cost,
        encrypted_passwords.argon2_t_cost,
        encrypted_passwords.argon2_p_cost,
    )
}

pub fn write_passwords(
    passwords: &[Password],
    master_password: &SecretString,
    base_dir: Option<&Path>,
) -> Result<Vec<String>, PasswordError> {
    let mut warnings: Vec<String> = Vec::new();

    let mut salt = [0u8; SALT_LEN];
    OsRng.fill_bytes(&mut salt);

    let mut nonce = [0u8; NONCE_LEN];
    OsRng.fill_bytes(&mut nonce);

    let encrypted_data = encrypt_passwords(passwords, master_password, &salt, &nonce, ARGON2_M_COST, ARGON2_T_COST, ARGON2_P_COST)?;

    let encrypted_passwords = EncryptedPasswords {
        version: 1,
        timestamp: Utc::now(),
        argon2_m_cost: ARGON2_M_COST,
        argon2_t_cost: ARGON2_T_COST,
        argon2_p_cost: ARGON2_P_COST,
        salt: salt.to_vec(),
        nonce: nonce.to_vec(),
        encrypted_data,
    };

    let path = get_passwords_path(base_dir)?;
    let parent_dir = path.parent().unwrap_or(&path);
    let backup_dir = parent_dir.join(BACKUP_DIR);

    // Ensure the data directory exists (first run / test isolation)
    fs::create_dir_all(parent_dir)?;

    if let Some(warning) = backup_passwords(&path, &backup_dir) {
        log::warn!("{warning}");
        warnings.push(warning);
    }

    let tmp_path = path.with_extension("bin.tmp");

    let file = File::create(&tmp_path)?;
    let mut writer = BufWriter::new(file);
    rmp_serde::encode::write_named(&mut writer, &encrypted_passwords)?;
    writer.flush()?;
    writer.into_inner().map_err(|e| e.into_error())?.sync_all()?;

    fs::rename(&tmp_path, &path)?;

    prune_backups(&backup_dir);

    Ok(warnings)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::password::Password;
    use secrecy::SecretString;
    use tempfile::tempdir;

    // Helper function to get a test path
    fn get_test_passwords_path(temp_dir: &Path) -> PathBuf {
        let mut path = temp_dir.to_path_buf();
        path.push(PASSWORDS_FILE);
        path
    }

    #[test]
    fn test_write_and_read_passwords() {
        let temp_dir = tempdir().unwrap();
        let test_path = get_test_passwords_path(temp_dir.path());

        let master_password = SecretString::from("test_master_password".to_string());
        let original_passwords = vec![
            Password {
                site: "site1".to_string(),
                username: "user1".to_string(),
                password: "pass1".to_string(),
                description: None,
            },
            Password {
                site: "site2".to_string(),
                username: "user2".to_string(),
                password: "pass2".to_string(),
                description: Some("desc2".to_string()),
            },
        ];

        // Write passwords
        write_passwords(&original_passwords, &master_password, Some(temp_dir.path())).unwrap();
        assert!(test_path.exists());

        // Read passwords
        let read_passwords_result = read_passwords(&master_password, Some(temp_dir.path())).unwrap();
        assert_eq!(original_passwords, read_passwords_result);

        // Test reading from non-existent file (should return empty vec)
        std::fs::remove_file(&test_path).unwrap();
        let empty_passwords = read_passwords(&master_password, Some(temp_dir.path())).unwrap();
        assert!(empty_passwords.is_empty());
    }

    #[test]
    fn test_write_leaves_no_tmp_file_on_success() {
        let temp_dir = tempdir().unwrap();
        let master_password = SecretString::from("test_master_password".to_string());
        let passwords = vec![Password {
            site: "site1".to_string(),
            username: "user1".to_string(),
            password: "pass1".to_string(),
            description: None,
        }];

        write_passwords(&passwords, &master_password, Some(temp_dir.path())).unwrap();

        let tmp_path = get_test_passwords_path(temp_dir.path()).with_extension("bin.tmp");
        assert!(!tmp_path.exists(), "tmp file should be cleaned up after successful write");
    }

    #[test]
    fn test_existing_file_intact_when_tmp_write_fails() {
        let temp_dir = tempdir().unwrap();
        let master_password = SecretString::from("test_master_password".to_string());
        let original_passwords = vec![Password {
            site: "original".to_string(),
            username: "user".to_string(),
            password: "pass".to_string(),
            description: None,
        }];

        // Write the original file
        write_passwords(&original_passwords, &master_password, Some(temp_dir.path())).unwrap();

        // Simulate a failed write by placing a directory where the tmp file would go
        // (rename will fail, leaving the original file intact)
        let tmp_path = get_test_passwords_path(temp_dir.path()).with_extension("bin.tmp");
        std::fs::create_dir(&tmp_path).unwrap();

        let new_passwords = vec![Password {
            site: "new".to_string(),
            username: "user".to_string(),
            password: "pass".to_string(),
            description: None,
        }];
        let result = write_passwords(&new_passwords, &master_password, Some(temp_dir.path()));
        assert!(result.is_err(), "write should fail when tmp path is blocked");

        // Original file must still be readable and intact
        std::fs::remove_dir(&tmp_path).unwrap();
        let recovered = read_passwords(&master_password, Some(temp_dir.path())).unwrap();
        assert_eq!(original_passwords, recovered);
    }


    #[test]
    fn test_read_passwords_non_existent_file() {
        let temp_dir = tempdir().unwrap();

        let master_password = SecretString::from("test_master_password".to_string());
        let passwords = read_passwords(&master_password, Some(temp_dir.path())).unwrap();
        assert!(passwords.is_empty());
    }

    fn make_password(site: &str) -> Password {
        Password { site: site.to_string(), username: "u".to_string(), password: "p".to_string(), description: None }
    }

    #[test]
    fn test_first_write_creates_no_backup() {
        let temp_dir = tempdir().unwrap();
        let master_password = SecretString::from("test_master_password".to_string());

        let warnings = write_passwords(&[make_password("site1")], &master_password, Some(temp_dir.path())).unwrap();

        assert!(warnings.is_empty(), "no backup warnings expected on first write");
        let backup_dir = temp_dir.path().join(BACKUP_DIR);
        assert!(!backup_dir.exists(), "backup dir should not be created on first write");
    }

    #[test]
    fn test_second_write_creates_backup() {
        let temp_dir = tempdir().unwrap();
        let master_password = SecretString::from("test_master_password".to_string());

        write_passwords(&[make_password("site1")], &master_password, Some(temp_dir.path())).unwrap();
        let warnings = write_passwords(&[make_password("site2")], &master_password, Some(temp_dir.path())).unwrap();

        assert!(warnings.is_empty(), "no warnings expected on successful backup");
        let backup_dir = temp_dir.path().join(BACKUP_DIR);
        let backups: Vec<_> = fs::read_dir(&backup_dir).unwrap()
            .filter_map(|e| e.ok())
            .filter(|e| e.path().extension().and_then(|x| x.to_str()) == Some("bak"))
            .collect();
        assert_eq!(backups.len(), 1, "expected exactly one backup after second write");
    }

    #[test]
    fn test_prune_keeps_only_five_backups() {
        let temp_dir = tempdir().unwrap();
        let master_password = SecretString::from("test_master_password".to_string());

        // Write 7 times — first write has nothing to back up, writes 2-7 each create a backup
        for i in 1..=7 {
            write_passwords(&[make_password(&format!("site{i}"))], &master_password, Some(temp_dir.path())).unwrap();
        }

        let backup_dir = temp_dir.path().join(BACKUP_DIR);
        let mut backups: Vec<_> = fs::read_dir(&backup_dir).unwrap()
            .filter_map(|e| e.ok())
            .filter(|e| e.path().extension().and_then(|x| x.to_str()) == Some("bak"))
            .collect();
        backups.sort_by_key(|e| e.file_name());

        assert_eq!(backups.len(), BACKUP_KEEP, "expected exactly {BACKUP_KEEP} backups after pruning");
    }

    #[test]
    fn test_backup_warning_when_backup_dir_blocked() {
        let temp_dir = tempdir().unwrap();
        let master_password = SecretString::from("test_master_password".to_string());

        // First write to create the passwords file
        write_passwords(&[make_password("site1")], &master_password, Some(temp_dir.path())).unwrap();

        // Block the backup dir by creating a file where the directory would be
        let backup_dir = temp_dir.path().join(BACKUP_DIR);
        fs::write(&backup_dir, b"not a directory").unwrap();

        let warnings = write_passwords(&[make_password("site2")], &master_password, Some(temp_dir.path())).unwrap();

        assert!(!warnings.is_empty(), "expected a backup warning when backup dir is blocked");
        assert!(warnings[0].contains("backup"), "warning should mention backup");
    }
}
