export type UserRole = "customer" | "landlord" | "admin";
export type UserStatus = "active" | "inactive" | "suspended";
export type Gender = "male" | "female" | "other";

export interface CustomerProfile {
  customer_id?: number;
  user_id?: number;
  nic: string;
  full_name: string;
  phone: string;
  date_of_birth?: string | null;
  gender?: Gender | null;
  address?: string | null;
}

export interface LandlordProfile {
  owner_id?: number;
  user_id?: number;
  nic: string;
  full_name: string;
  phone: string;
  description?: string | null;
}

export interface AuthUser {
  user_id: number;
  email: string;
  role: UserRole;
  status: UserStatus;
  created_at?: string;
  updated_at?: string;
  profile: CustomerProfile | LandlordProfile | null;
}

export interface RegisterRequest {
  email: string;
  password: string;
  role?: "customer" | "landlord";
  nic: string;
  full_name: string;
  phone: string;
  date_of_birth?: string;
  gender?: Gender;
  address?: string;
  description?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthSuccessData {
  token: string;
  user: AuthUser;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
}

export interface UpdateProfileRequest {
  email?: string;
  full_name?: string;
  phone?: string;
  nic?: string;
  date_of_birth?: string;
  gender?: Gender;
  address?: string;
  description?: string;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface DeactivateAccountRequest {
  password: string;
}
