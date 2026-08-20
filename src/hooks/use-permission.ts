import { useMemo, useCallback } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { PERMISSIONS, PermissionName } from '@/common/constants';

export function usePermission() {
  const user = useAuthStore((state) => state.user);

  const permissions = useMemo(() => {
    return user?.permissions || [];
  }, [user?.permissions]);

  const hasPermission = useCallback(
    (permission: PermissionName | string): boolean => {
      if (!user) return false;
      return permissions.includes(permission);
    },
    [user, permissions]
  );

  const hasAnyPermission = useCallback(
    (perms: (PermissionName | string)[]): boolean => {
      if (!user) return false;
      return perms.some((p) => permissions.includes(p));
    },
    [user, permissions]
  );

  const hasAllPermissions = useCallback(
    (perms: (PermissionName | string)[]): boolean => {
      if (!user) return false;
      return perms.every((p) => permissions.includes(p));
    },
    [user, permissions]
  );

  const isAdmin = useMemo(() => {
    return hasPermission(PERMISSIONS.ROLE_PERMISSION_ASSIGN);
  }, [hasPermission]);

  return {
    user,
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin,
  };
}
