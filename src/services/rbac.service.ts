import { apiClient } from '@/lib/api-client';
import {
  ApiResponse,
  Role,
  Permission,
  AuditLog,
  CreateRoleRequest,
  UpdateRoleRequest,
  AssignRolePermissionsRequest,
} from '@/types/auth';

export interface RoleListResponse {
  data: Role[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AuditLogListResponse {
  data: AuditLog[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AuditLogQueryParams {
  actorId?: string;
  action?: string;
  targetType?: string;
  targetId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export const rbacService = {
  // Roles
  async getRoles(params?: {
    name?: string;
    isSystem?: boolean;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<Role[]> & { meta?: RoleListResponse['meta'] }> {
    const response = await apiClient.get('/roles', { params });
    return response.data;
  },

  async getRole(id: string): Promise<ApiResponse<Role>> {
    const response = await apiClient.get(`/roles/${id}`);
    return response.data;
  },

  async createRole(data: CreateRoleRequest): Promise<ApiResponse<Role>> {
    const response = await apiClient.post('/roles', data);
    return response.data;
  },

  async updateRole(id: string, data: UpdateRoleRequest): Promise<ApiResponse<Role>> {
    const response = await apiClient.put(`/roles/${id}`, data);
    return response.data;
  },

  async deleteRole(id: string): Promise<ApiResponse> {
    const response = await apiClient.delete(`/roles/${id}`);
    return response.data;
  },

  // Permissions
  async getPermissions(params?: {
    resource?: string;
    action?: string;
    search?: string;
  }): Promise<ApiResponse<Permission[]>> {
    const response = await apiClient.get('/permissions', { params });
    return response.data;
  },

  async getRolePermissions(roleId: string): Promise<ApiResponse<Permission[]>> {
    const response = await apiClient.get(`/roles/${roleId}/permissions`);
    return response.data;
  },

  async assignRolePermissions(
    roleId: string,
    data: AssignRolePermissionsRequest
  ): Promise<ApiResponse<Role>> {
    const response = await apiClient.put(`/roles/${roleId}/permissions`, data);
    return response.data;
  },

  async removeRolePermission(roleId: string, permissionId: string): Promise<ApiResponse> {
    const response = await apiClient.delete(`/roles/${roleId}/permissions/${permissionId}`);
    return response.data;
  },

  // User Role Assignment
  async updateUserRole(userId: string, roleId: string): Promise<ApiResponse> {
    const response = await apiClient.put(`/users/${userId}`, { roleId });
    return response.data;
  },

  // Audit Logs
  async getAuditLogs(
    params?: AuditLogQueryParams
  ): Promise<ApiResponse<AuditLog[]> & { meta?: AuditLogListResponse['meta'] }> {
    const response = await apiClient.get('/audit-logs', { params });
    return response.data;
  },

  async archiveAndCleanupAuditLogs(retentionDays?: number): Promise<
    ApiResponse<{
      archivedCount: number;
      cutoffDate: string;
      retentionDays: number;
      archiveFileName?: string;
      r2Uploaded?: boolean;
    }>
  > {
    const response = await apiClient.post('/audit-logs/archive-cleanup', { retentionDays });
    return response.data;
  },
};
