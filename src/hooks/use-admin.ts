import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AuditLogQueryParams, rbacService } from '@/services/rbac.service';
import { userService } from '@/services/user.service';
import { CreateAdminUserInput, UpdateAdminUserInput, UserListParams } from '@/types/admin';

export const adminQueryKeys = {
  root: ['admin'] as const,
  stats: () => [...adminQueryKeys.root, 'stats'] as const,
  users: () => [...adminQueryKeys.root, 'users'] as const,
  userList: (params: UserListParams) => [...adminQueryKeys.users(), params] as const,
  user: (id: string) => [...adminQueryKeys.users(), 'detail', id] as const,
  roles: () => ['rbac-roles'] as const,
  auditLogs: () => [...adminQueryKeys.root, 'audit-logs'] as const,
  auditLogList: (params: AuditLogQueryParams) => [...adminQueryKeys.auditLogs(), params] as const,
};

export function useAdminStats() {
  return useQuery({
    queryKey: adminQueryKeys.stats(),
    queryFn: () => userService.getAdminStats(),
    staleTime: 60_000,
  });
}

export function useAdminUsers(params: UserListParams) {
  return useQuery({
    queryKey: adminQueryKeys.userList(params),
    queryFn: () => userService.getUsers(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useAdminUser(id: string) {
  return useQuery({
    queryKey: adminQueryKeys.user(id),
    queryFn: () => userService.getUserById(id),
    enabled: Boolean(id),
  });
}

export function useAdminRoles() {
  return useQuery({
    queryKey: adminQueryKeys.roles(),
    queryFn: () => rbacService.getRoles({ limit: 100 }),
    staleTime: 60_000,
  });
}

export function useAdminAuditLogs(params: AuditLogQueryParams, enabled = true) {
  return useQuery({
    queryKey: adminQueryKeys.auditLogList(params),
    queryFn: () => rbacService.getAuditLogs(params),
    placeholderData: (previousData) => previousData,
    enabled,
  });
}

function useInvalidateAdminData() {
  const queryClient = useQueryClient();

  return async (userId?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.users() }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.auditLogs() }),
      ...(userId
        ? [queryClient.invalidateQueries({ queryKey: adminQueryKeys.user(userId) })]
        : []),
    ]);
  };
}

export function useCreateAdminUser() {
  const invalidateAdminData = useInvalidateAdminData();
  return useMutation({
    mutationFn: (data: CreateAdminUserInput) => userService.createUser(data),
    onSuccess: () => invalidateAdminData(),
  });
}

export function useUpdateAdminUser() {
  const invalidateAdminData = useInvalidateAdminData();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateAdminUserInput }) =>
      userService.updateUser(id, data),
    onSuccess: (_response, variables) => invalidateAdminData(variables.id),
  });
}

export function useDeleteAdminUser() {
  const invalidateAdminData = useInvalidateAdminData();
  return useMutation({
    mutationFn: (id: string) => userService.deleteUser(id),
    onSuccess: (_response, id) => invalidateAdminData(id),
  });
}

export function useRestoreAdminUser() {
  const invalidateAdminData = useInvalidateAdminData();
  return useMutation({
    mutationFn: (id: string) => userService.restoreUser(id),
    onSuccess: (_response, id) => invalidateAdminData(id),
  });
}

export function useArchiveCleanupAuditLogs() {
  const invalidateAdminData = useInvalidateAdminData();
  return useMutation({
    mutationFn: (retentionDays?: number) => rbacService.archiveAndCleanupAuditLogs(retentionDays),
    onSuccess: () => invalidateAdminData(),
  });
}
