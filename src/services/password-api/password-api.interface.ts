export interface Password {
  site: string;
  username: string;
  password: string;
  description?: string;
}

export interface FrontendError {
  message: string;
}
