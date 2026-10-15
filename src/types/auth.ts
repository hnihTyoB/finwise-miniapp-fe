import { PaginationMeta } from "./wallet";

export interface Permission {
  id: string;
  name: string;
  description?: string | null;
  resource: string;
  action: string;
  isSystem: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RolePermission {
  id: string;
  roleId: string;
  permissionId: string;
  permission?: Permission;
}

export interface Role {
  id: string;
  name: string;
  description?: string | null;
  isSystem?: boolean;
  _count?: {
    users: number;
    rolePermissions: number;
  };
  rolePermissions?: RolePermission[];
  createdAt?: string;
  updatedAt?: string;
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
  permissions?: string[];
  isActive: boolean;
  zaloLinked?: boolean;  // true nếu đã liên kết tài khoản Zalo
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  targetLabel?: string | null;
  previousState?: unknown;
  newState?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
  permissionIds?: string[];
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
}

export interface AssignRolePermissionsRequest {
  permissionIds: string[];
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
  phoneNumber?: string;
}

export interface UpdateAvatarRequest {
  avatarUrl: string | null;
  avatarPositionX?: number;
  avatarPositionY?: number;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName?: string;
  phoneNumber?: string;
}

export interface UpdatePasswordRequest {
  oldPassword?: string;
  currentPassword?: string;
  newPassword: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface SessionQuery {
  page?: number;
  limit?: number;
}

export interface Session {
  id: string;
  deviceName: string;
  ipAddress: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface SessionsResponse extends ApiResponse<Session[]> {
  meta: PaginationMeta;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown[] | null;
}

