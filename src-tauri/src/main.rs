#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod password;

use aes_gcm::{
    aead::{Aead, AeadCore, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::{password_hash::Error as ArgonError, Argon2};
use chrono::{DateTime, Utc};
use password::Password;
use rand::rngs::OsRng;
use rand::RngCore;
use rmp_serde;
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

fn get_passwords_path() -> Result<PathBuf, io::Error> {
    let mut path = tauri::api::path::app_data_dir(&tauri::Config::default())
        .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "Failed to get app data dir"))?;
    path.push(PASSWORDS_FILE);
    Ok(path)
}

fn derive_key(password: &str, salt: &[u8]) -> Result<[u8; 32], PasswordError> {
    let mut key = [0u8; 32];
    Argon2::default()
        .hash_password_into(password.as_bytes(), salt, &mut key)
        .map_err(|e| PasswordError::PasswordHash(e.into()))?;
    Ok(key)
}

#[tauri::command]
fn list_passwords(master_password: String) -> Result<Vec<Password>, String> {
    let path = get_passwords_path().map_err(|e| e.to_string())?;
    if !path.exists() {
        return Ok(Vec::new());
    }

    let file = File::open(path).map_err(|e| e.to_string())?;
    let reader = BufReader::new(file);
    let encrypted_passwords: EncryptedPasswords =
        rmp_serde::from_read(reader).map_err(|e| e.to_string())?;

    let key = derive_key(&master_password, &encrypted_passwords.salt).map_err(|e| e.to_string())?;
    let cipher = Aes256Gcm::new(&key.into());
    let nonce = Nonce::from_slice(&encrypted_passwords.nonce);

    let decrypted_data = cipher
        .decrypt(nonce, encrypted_passwords.encrypted_data.as_ref())
        .map_err(|e| PasswordError::Decryption(e.to_string()).to_string())?;

    let passwords: Vec<Password> =
        rmp_serde::from_slice(&decrypted_data).map_err(|e| e.to_string())?;
    Ok(passwords)
}

#[tauri::command]
fn save_passwords(master_password: String, passwords: Vec<Password>) -> Result<(), String> {
    let mut unique_keys = HashSet::new();
    for p in &passwords {
        let key = (p.site.clone(), p.username.clone());
        if !unique_keys.insert(key.clone()) {
            return Err(PasswordError::DuplicateEntry {
                site: key.0,
                username: key.1,
            }
            .to_string());
        }
    }

    let mut salt = [0u8; SALT_LEN];
    OsRng.fill_bytes(&mut salt);

    let key = derive_key(&master_password, &salt).map_err(|e| e.to_string())?;
    let cipher = Aes256Gcm::new(&key.into());
    let nonce = Aes256Gcm::generate_nonce(&mut OsRng);

    let serialized_passwords = rmp_serde::to_vec_named(&passwords).map_err(|e| e.to_string())?;

    let encrypted_data = cipher
        .encrypt(&nonce, serialized_passwords.as_ref())
        .map_err(|e| PasswordError::Encryption(e.to_string()).to_string())?;

    let encrypted_passwords = EncryptedPasswords {
        version: 1,
        timestamp: Utc::now(),
        salt: salt.to_vec(),
        nonce: nonce.to_vec(),
        encrypted_data,
    };

    let path = get_passwords_path().map_err(|e| e.to_string())?;
    let file = File::create(path).map_err(|e| e.to_string())?;
    let mut writer = BufWriter::new(file);
    rmp_serde::encode::write_named(&mut writer, &encrypted_passwords)
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn main() {
    env_logger::init();
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![list_passwords, save_passwords])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
