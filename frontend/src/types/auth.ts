export interface AdminUser {
  id: number;
  email: string;
  role: "admin";
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface AuthResponse {
  user: AdminUser;
}
