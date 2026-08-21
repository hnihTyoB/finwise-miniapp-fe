import { apiClient } from '@/lib/api-client';
import { ApiResponse } from '@/types/auth';
import {
  AdminStats,
  AdminActionResponse,
  AdminUser,
  CreateAdminUserInput,
  PaginationMeta,
  UpdateAdminUserInput,
  UserListParams,
} from '@/types/admin';

export type UserListResponse = ApiResponse<AdminUser[]> & { meta: PaginationMeta };

export const userService = {
  async getUsers(params?: UserListParams): Promise<UserListResponse> {
    const response = await apiClient.get('/users', { params });
    return response.data;
  },

  async getUserById(id: string): Promise<ApiResponse<AdminUser>> {
    const response = await apiClient.get(`/users/${id}`);
    return response.data;
  },

  async createUser(data: CreateAdminUserInput): Promise<ApiResponse<AdminUser>> {
    const response = await apiClient.post('/users', data);
    return response.data;
  },

  async updateUser(id: string, data: UpdateAdminUserInput): Promise<ApiResponse<AdminUser>> {
    const response = await apiClient.put(`/users/${id}`, data);
    return response.data;
  },

  async deleteUser(id: string): Promise<AdminActionResponse> {
    const response = await apiClient.delete(`/users/${id}`);
    return response.data;
  },

  async restoreUser(id: string): Promise<ApiResponse<AdminUser>> {
    const response = await apiClient.post(`/users/${id}/restore`);
    return response.data;
  },

  async getAdminStats(): Promise<ApiResponse<AdminStats>> {
    const response = await apiClient.get('/users/admin/stats');
    return response.data;
  },
};
