#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod crypto;
mod error;
mod password;
mod storage;

use error::{FrontendError, PasswordError};
use password::Password;
use secrecy::SecretString;
use serde::Serialize;
use std::collections::HashSet;

#[derive(Serialize)]
struct SaveResult {
    warnings: Vec<String>,
}

#[tauri::command]
fn list_passwords(master_password: SecretString) -> Result<Vec<Password>, FrontendError> {
    storage::read_passwords(&master_password, None).map_err(FrontendError::from)
}

#[tauri::command]
fn save_passwords(
    master_password: SecretString,
    passwords: Vec<Password>,
) -> Result<SaveResult, FrontendError> {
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

    let warnings = storage::write_passwords(&passwords, &master_password, None).map_err(FrontendError::from)?;
    Ok(SaveResult { warnings })
}

fn main() {
    env_logger::init();
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![list_passwords, save_passwords])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
