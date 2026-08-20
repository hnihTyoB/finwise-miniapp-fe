import React from 'react';
import { PermissionName } from '@/common/constants';
import { usePermission } from '@/hooks/use-permission';

export interface PermissionGateProps {
  permission?: PermissionName | string;
  permissions?: (PermissionName | string)[];
  mode?: 'all' | 'any';
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const PermissionGate: React.FC<PermissionGateProps> = ({
  permission,
  permissions,
  mode = 'all',
  fallback = null,
  children,
}) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermission();

  let isAllowed = false;

  if (permission) {
    isAllowed = hasPermission(permission);
  } else if (permissions && permissions.length > 0) {
    isAllowed =
      mode === 'any' ? hasAnyPermission(permissions) : hasAllPermissions(permissions);
  } else {
    // If no permission specified, allow by default
    isAllowed = true;
  }

  if (!isAllowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
