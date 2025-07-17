use crate::crypto::{decrypt_passwords, encrypt_passwords};
use crate::error::PasswordError;
use crate::password::Password;
use chrono::{DateTime, Utc};
use rand::rngs::OsRng;
use rand::RngCore;
use secrecy::SecretString;
use serde::{Deserialize, Serialize};
use std::fs::File;
use std::io::{self, BufReader, BufWriter};
use std::path::PathBuf;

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

fn get_passwords_path() -> Result<PathBuf, PasswordError> {
    let mut path = tauri::api::path::app_data_dir(&tauri::Config::default())
        .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "Failed to get app data dir"))?;
    path.push(PASSWORDS_FILE);
    Ok(path)
}

pub fn read_passwords(
    master_password: &SecretString,
) -> Result<Vec<Password>, PasswordError> {
    let path = get_passwords_path()?;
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

    let path = get_passwords_path()?;
    let file = File::create(path)?;
    let mut writer = BufWriter::new(file);
    rmp_serde::encode::write_named(&mut writer, &encrypted_passwords)?;
    Ok(())
}
