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

#[derive(Serialize, Deserialize)]
struct EncryptedPasswords {
    version: u32,
    timestamp: DateTime<Utc>,
    salt: Vec<u8>,
    nonce: Vec<u8>,
    encrypted_data: Vec<u8>,
}

fn get_passwords_path(base_dir: Option<&Path>) -> Result<PathBuf, PasswordError> {
    let mut path = if let Some(dir) = base_dir {
        dir.to_path_buf()
    } else {
        tauri::api::path::app_data_dir(&tauri::Config::default())
            .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "Failed to get app data dir"))?
    };
    path.push(PASSWORDS_FILE);
    Ok(path)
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
    )
}

pub fn write_passwords(
    passwords: &[Password],
    master_password: &SecretString,
    base_dir: Option<&Path>,
) -> Result<(), PasswordError> {
    let mut salt = [0u8; SALT_LEN];
    OsRng.fill_bytes(&mut salt);

    let mut nonce = [0u8; NONCE_LEN];
    OsRng.fill_bytes(&mut nonce);

    let encrypted_data = encrypt_passwords(passwords, master_password, &salt, &nonce)?;

    let encrypted_passwords = EncryptedPasswords {
        version: 1,
        timestamp: Utc::now(),
        salt: salt.to_vec(),
        nonce: nonce.to_vec(),
        encrypted_data,
    };

    let path = get_passwords_path(base_dir)?;
    let tmp_path = path.with_extension("bin.tmp");

    let file = File::create(&tmp_path)?;
    let mut writer = BufWriter::new(file);
    rmp_serde::encode::write_named(&mut writer, &encrypted_passwords)?;
    writer.flush()?;
    writer.into_inner().map_err(|e| e.into_error())?.sync_all()?;

    fs::rename(&tmp_path, &path)?;
    Ok(())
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
}
