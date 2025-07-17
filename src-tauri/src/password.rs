use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct Password {
    pub site: String,
    pub username: String,
    pub password: String,
    pub description: Option<String>,
}