use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct Password {
    pub site: String,
    pub username: String,
    pub password: String,
    pub description: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_password_serialization_deserialization() {
        let password = Password {
            site: "example.com".to_string(),
            username: "testuser".to_string(),
            password: "testpass".to_string(),
            description: Some("A test password".to_string()),
        };

        let serialized = rmp_serde::to_vec_named(&password).unwrap();
        let deserialized: Password = rmp_serde::from_slice(&serialized).unwrap();

        assert_eq!(password, deserialized);
    }
}