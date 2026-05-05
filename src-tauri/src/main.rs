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
use std::path::PathBuf;
use tauri::Manager;

#[derive(Serialize)]
struct SaveResult {
    warnings: Vec<String>,
}

struct AppState {
    data_dir: PathBuf,
}

#[tauri::command]
fn list_passwords(
    state: tauri::State<AppState>,
    master_password: SecretString,
) -> Result<Vec<Password>, FrontendError> {
    storage::read_passwords(&master_password, &state.data_dir).map_err(FrontendError::from)
}

#[tauri::command]
fn save_passwords(
    state: tauri::State<AppState>,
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

    let warnings = storage::write_passwords(&passwords, &master_password, &state.data_dir)
        .map_err(FrontendError::from)?;
    Ok(SaveResult { warnings })
}

fn resolve_data_dir(app: &tauri::App) -> Result<PathBuf, Box<dyn std::error::Error>> {
    #[cfg(debug_assertions)]
    {
        if let Ok(dir) = std::env::var("GERONA_DATA_DIR") {
            return Ok(PathBuf::from(dir));
        }
        let lockfile = std::path::Path::new("/tmp/gerona-e2e-testrun");
        if lockfile.exists() {
            if let Ok(dir) = std::fs::read_to_string(lockfile) {
                return Ok(PathBuf::from(dir.trim()));
            }
        }
    }
    Ok(app.path().app_data_dir()?)
}

fn main() {
    env_logger::init();
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = resolve_data_dir(app)?;
            app.manage(AppState { data_dir });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![list_passwords, save_passwords])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
