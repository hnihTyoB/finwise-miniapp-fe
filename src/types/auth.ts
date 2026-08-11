export interface Role {
  id: string;
  name: 'ADMIN' | 'MANAGER' | 'USER';
}

export interface User {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
  avatarPositionX: number;
  avatarPositionY: number;
  phoneNumber?: string | null;
  roleId: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  fullName?: string;
  avatarUrl?: string | null;
  avatarPositionX?: number;
  avatarPositionY?: number;
  phoneNumber?: string;
}

export interface Session {
  id: string;
  deviceName: string;
  ipAddress: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  errors?: any[] | null;
}
