use argon2::password_hash::Error as ArgonError;
use serde::Serialize;
use thiserror::Error;
use std::io;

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

#[derive(Serialize)]
pub struct FrontendError {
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
