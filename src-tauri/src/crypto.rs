use crate::error::PasswordError;
use crate::password::Password;
use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::{Argon2, Params};
use secrecy::{ExposeSecret, SecretString, Zeroize};

pub fn derive_key(password: &SecretString, salt: &[u8], m_cost: u32, t_cost: u32, p_cost: u32) -> Result<[u8; 32], PasswordError> {
    let mut key = [0u8; 32];
    let params = Params::new(m_cost, t_cost, p_cost, Some(32))
        .map_err(|e| PasswordError::PasswordHash(e.into()))?;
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
    m_cost: u32,
    t_cost: u32,
    p_cost: u32,
) -> Result<Vec<u8>, PasswordError> {
    let mut key = derive_key(master_password, salt, m_cost, t_cost, p_cost)?;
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
    m_cost: u32,
    t_cost: u32,
    p_cost: u32,
) -> Result<Vec<Password>, PasswordError> {
    let mut key = derive_key(master_password, salt, m_cost, t_cost, p_cost)?;
    let cipher = Aes256Gcm::new(&key.into());
    key.zeroize();

    let decrypted_data = cipher
        .decrypt(Nonce::from_slice(nonce), encrypted_data)
        .map_err(|e| PasswordError::Decryption(e.to_string()))?;

    let passwords: Vec<Password> = rmp_serde::from_slice(&decrypted_data)?;
    Ok(passwords)
}

#[cfg(test)]
mod tests {
    use super::*;
    use rand::rngs::OsRng;
    use rand::RngCore;
    use secrecy::SecretString;

    const SALT_LEN: usize = 16;
    const NONCE_LEN: usize = 12;
    // Use minimal params in tests for speed — correctness not strength is being tested
    const M_COST: u32 = 8;
    const T_COST: u32 = 1;
    const P_COST: u32 = 1;

    fn generate_random_bytes(len: usize) -> Vec<u8> {
        let mut bytes = vec![0u8; len];
        OsRng.fill_bytes(&mut bytes);
        bytes
    }

    #[test]
    fn test_derive_key_consistency() {
        let master_password = SecretString::from("test_master_password".to_string());
        let salt = generate_random_bytes(SALT_LEN);

        let key1 = derive_key(&master_password, &salt, M_COST, T_COST, P_COST).unwrap();
        let key2 = derive_key(&master_password, &salt, M_COST, T_COST, P_COST).unwrap();

        assert_eq!(key1, key2);
    }

    #[test]
    fn test_encrypt_decrypt_passwords() {
        let master_password = SecretString::from("test_master_password".to_string());
        let salt = generate_random_bytes(SALT_LEN);
        let nonce = generate_random_bytes(NONCE_LEN);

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

        let encrypted_data = encrypt_passwords(
            &original_passwords,
            &master_password,
            &salt,
            &nonce,
            M_COST, T_COST, P_COST,
        )
        .unwrap();

        let decrypted_passwords = decrypt_passwords(
            &encrypted_data,
            &master_password,
            &salt,
            &nonce,
            M_COST, T_COST, P_COST,
        )
        .unwrap();

        assert_eq!(original_passwords, decrypted_passwords);
    }

    #[test]
    fn test_decrypt_with_wrong_password() {
        let master_password = SecretString::from("test_master_password".to_string());
        let wrong_password = SecretString::from("wrong_password".to_string());
        let salt = generate_random_bytes(SALT_LEN);
        let nonce = generate_random_bytes(NONCE_LEN);

        let original_passwords = vec![
            Password {
                site: "site1".to_string(),
                username: "user1".to_string(),
                password: "pass1".to_string(),
                description: None,
            },
        ];

        let encrypted_data = encrypt_passwords(
            &original_passwords,
            &master_password,
            &salt,
            &nonce,
            M_COST, T_COST, P_COST,
        )
        .unwrap();

        let result = decrypt_passwords(
            &encrypted_data,
            &wrong_password,
            &salt,
            &nonce,
            M_COST, T_COST, P_COST,
        );

        assert!(result.is_err());
        assert!(matches!(result.unwrap_err(), PasswordError::Decryption(_)));
    }

    #[test]
    fn test_decrypt_with_wrong_nonce() {
        let master_password = SecretString::from("test_master_password".to_string());
        let salt = generate_random_bytes(SALT_LEN);
        let nonce = generate_random_bytes(NONCE_LEN);
        let wrong_nonce = generate_random_bytes(NONCE_LEN);

        let original_passwords = vec![
            Password {
                site: "site1".to_string(),
                username: "user1".to_string(),
                password: "pass1".to_string(),
                description: None,
            },
        ];

        let encrypted_data = encrypt_passwords(
            &original_passwords,
            &master_password,
            &salt,
            &nonce,
            M_COST, T_COST, P_COST,
        )
        .unwrap();

        let result = decrypt_passwords(
            &encrypted_data,
            &master_password,
            &salt,
            &wrong_nonce,
            M_COST, T_COST, P_COST,
        );

        assert!(result.is_err());
        assert!(matches!(result.unwrap_err(), PasswordError::Decryption(_)));
    }

    #[test]
    fn test_encrypt_different_nonce_different_output() {
        let master_password = SecretString::from("test_master_password".to_string());
        let salt = generate_random_bytes(SALT_LEN);
        let nonce1 = generate_random_bytes(NONCE_LEN);
        let nonce2 = generate_random_bytes(NONCE_LEN);

        let original_passwords = vec![
            Password {
                site: "site1".to_string(),
                username: "user1".to_string(),
                password: "pass1".to_string(),
                description: None,
            },
        ];

        let encrypted_data1 = encrypt_passwords(
            &original_passwords,
            &master_password,
            &salt,
            &nonce1,
            M_COST, T_COST, P_COST,
        )
        .unwrap();

        let encrypted_data2 = encrypt_passwords(
            &original_passwords,
            &master_password,
            &salt,
            &nonce2,
            M_COST, T_COST, P_COST,
        )
        .unwrap();

        assert_ne!(encrypted_data1, encrypted_data2);
    }
}