use crate::error::PasswordError;
use crate::password::Password;
use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::{Argon2, Params};
use secrecy::{ExposeSecret, SecretString, Zeroize};


pub fn derive_key(password: &SecretString, salt: &[u8]) -> Result<[u8; 32], PasswordError> {
    let mut key = [0u8; 32];
    let params = Params::new(15 * 1024, 2, 1, Some(32)).unwrap();
    Argon2::new(argon2::Algorithm::Argon2id, argon2::Version::V0x13, params)
        .hash_password_into(password.expose_secret().as_bytes(), salt, &mut key)
        .map_err(|e| PasswordError::PasswordHash(e.into()))?;
    Ok(key)
}

pub fn encrypt_passwords(
    passwords: &[Password],
    master_password: &SecretString,
    salt: &[u8],
    nonce: &[u8],
) -> Result<Vec<u8>, PasswordError> {
    let mut key = derive_key(master_password, salt)?;
    let cipher = Aes256Gcm::new(&key.into());
    key.zeroize();

    let serialized_passwords = rmp_serde::to_vec_named(passwords)?;
    let encrypted_data = cipher
        .encrypt(Nonce::from_slice(nonce), serialized_passwords.as_ref())
        .map_err(|e| PasswordError::Encryption(e.to_string()))?;

    Ok(encrypted_data)
}

pub fn decrypt_passwords(
    encrypted_data: &[u8],
    master_password: &SecretString,
    salt: &[u8],
    nonce: &[u8],
) -> Result<Vec<Password>, PasswordError> {
    let mut key = derive_key(master_password, salt)?;
    let cipher = Aes256Gcm::new(&key.into());
    key.zeroize();

    let decrypted_data = cipher
        .decrypt(Nonce::from_slice(nonce), encrypted_data)
        .map_err(|e| PasswordError::Decryption(e.to_string()))?;

    let passwords: Vec<Password> = rmp_serde::from_slice(&decrypted_data)?;
    Ok(passwords)
}
