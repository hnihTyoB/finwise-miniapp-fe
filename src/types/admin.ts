import { User } from '@/types/auth';

export interface AdminUser extends User {
  deletedAt?: string | null;
  deletedBy?: string | null;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  deletedUsers: number;
  totalRoles: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UserListParams {
  email?: string;
  fullName?: string;
  roleName?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateAdminUserInput {
  email: string;
  password: string;
  roleId: string;
  fullName?: string;
}

export interface UpdateAdminUserInput {
  isActive?: boolean;
  roleId?: string;
}

export interface AdminActionResponse {
  success: boolean;
  message: string;
  data?: unknown;
  errors?: unknown[] | null;
}
