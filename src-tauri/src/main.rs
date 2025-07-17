#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod password;

use aes_gcm::{
    aead::{Aead, AeadCore, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::{password_hash::Error as ArgonError, Argon2, Params};
use chrono::{DateTime, Utc};
use password::Password;
use rand::rngs::OsRng;
use rand::RngCore;
use rmp_serde;
use secrecy::{ExposeSecret, SecretString, Zeroize};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs::File;
use std::io::{self, BufReader, BufWriter};
use std::path::PathBuf;
use thiserror::Error;

const PASSWORDS_FILE: &str = "passwords.bin";
const SALT_LEN: usize = 16; // 128 bits

#[derive(Serialize, Deserialize)]
struct EncryptedPasswords {
    version: u32,
    timestamp: DateTime<Utc>,
    salt: Vec<u8>,
    nonce: Vec<u8>,
    encrypted_data: Vec<u8>,
}

#[derive(Error, Debug)]
pub enum PasswordError {
    #[error("I/O error: {0}")]
    Io(#[from] io::Error),
    #[error("Serialization error: {0}")]
    Serialize(#[from] rmp_serde::encode::Error),
    #[error("Deserialization error: {0}")]
    Deserialize(#[from] rmp_serde::decode::Error),
    #[error("Duplicate password entry for site '{site}' and username '{username}'")]
    DuplicateEntry { site: String, username: String },
    #[error("Encryption error: {0}")]
    Encryption(String),
    #[error("Decryption error: {0}")]
    Decryption(String),
    #[error("Password hashing error: {0}")]
    PasswordHash(ArgonError),
}

// Create a new error type for the frontend that doesn't contain sensitive information
#[derive(Serialize)]
struct FrontendError {
    message: String,
}

impl From<PasswordError> for FrontendError {
    fn from(error: PasswordError) -> Self {
        log::error!("Error: {:?}", error);
        match error {
            PasswordError::DuplicateEntry { site, username } => FrontendError {
                message: format!("Duplicate password for site '{}' and username '{}'", site, username),
            },
            _ => FrontendError {
                message: "An internal error occurred".to_string(),
            },
        }
    }
}

fn get_passwords_path() -> Result<PathBuf, PasswordError> {
    let mut path = tauri::api::path::app_data_dir(&tauri::Config::default())
        .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "Failed to get app data dir"))?;
    path.push(PASSWORDS_FILE);
    Ok(path)
}

fn derive_key(password: &SecretString, salt: &[u8]) -> Result<[u8; 32], PasswordError> {
    let mut key = [0u8; 32];
    let params = Params::new(15 * 1024, 2, 1, Some(32)).unwrap();
    Argon2::new(argon2::Algorithm::Argon2id, argon2::Version::V0x13, params)
        .hash_password_into(password.expose_secret().as_bytes(), salt, &mut key)
        .map_err(|e| PasswordError::PasswordHash(e.into()))?;
    Ok(key)
}

#[tauri::command]
fn list_passwords(master_password: SecretString) -> Result<Vec<Password>, FrontendError> {
    let path = get_passwords_path().map_err(PasswordError::from)?;
    if !path.exists() {
        return Ok(Vec::new());
    }

    let file = File::open(path).map_err(PasswordError::from)?;
    let reader = BufReader::new(file);
    let encrypted_passwords: EncryptedPasswords = rmp_serde::from_read(reader).map_err(PasswordError::from)?;

    let mut key = derive_key(&master_password, &encrypted_passwords.salt).map_err(PasswordError::from)?;
    let cipher = Aes256Gcm::new(&key.into());
    key.zeroize();
    let nonce = Nonce::from_slice(&encrypted_passwords.nonce);

    let decrypted_data = cipher
        .decrypt(nonce, encrypted_passwords.encrypted_data.as_ref())
        .map_err(|e| PasswordError::Decryption(e.to_string()))?;

    let passwords: Vec<Password> = rmp_serde::from_slice(&decrypted_data).map_err(PasswordError::from)?;
    Ok(passwords)
}

#[tauri::command]
fn save_passwords(
    master_password: SecretString,
    passwords: Vec<Password>,
) -> Result<(), FrontendError> {
    let mut unique_keys = HashSet::new();
    for p in &passwords {
        let key = (p.site.clone(), p.username.clone());
        if !unique_keys.insert(key.clone()) {
            return Err(PasswordError::DuplicateEntry {
                site: key.0,
                username: key.1,
            }
            .into());
        }
    }

    let mut salt = [0u8; SALT_LEN];
    OsRng.fill_bytes(&mut salt);

    let mut key = derive_key(&master_password, &salt).map_err(PasswordError::from)?;
    let cipher = Aes256Gcm::new(&key.into());
    key.zeroize();
    let nonce = Aes256Gcm::generate_nonce(&mut OsRng);

    let serialized_passwords = rmp_serde::to_vec_named(&passwords).map_err(PasswordError::from)?;

    let encrypted_data = cipher
        .encrypt(&nonce, serialized_passwords.as_ref())
        .map_err(|e| PasswordError::Encryption(e.to_string()))?;

    let encrypted_passwords = EncryptedPasswords {
        version: 1,
        timestamp: Utc::now(),
        salt: salt.to_vec(),
        nonce: nonce.to_vec(),
        encrypted_data,
    };

    let path = get_passwords_path().map_err(PasswordError::from)?;
    let file = File::create(path).map_err(PasswordError::from)?;
    let mut writer = BufWriter::new(file);
    rmp_serde::encode::write_named(&mut writer, &encrypted_passwords).map_err(PasswordError::from)?;
    Ok(())
}

fn main() {
    env_logger::init();
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![list_passwords, save_passwords])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
