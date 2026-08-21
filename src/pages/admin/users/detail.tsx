import React, { useEffect, useState } from 'react';
import { Header, Page, useNavigate, useParams, useSnackbar } from 'zmp-ui';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { PERMISSIONS } from '@/common/constants';
import {
  useAdminAuditLogs,
  useAdminRoles,
  useAdminUser,
  useRestoreAdminUser,
  useUpdateAdminUser,
} from '@/hooks/use-admin';
import { usePermission } from '@/hooks/use-permission';
import { useI18n } from '@/i18n';
import { getErrorMessage } from '@/lib/error-message';
import { AdminSkeleton } from '@/pages/admin/components/AdminSkeleton';
import { AuditLogCard } from '@/pages/admin/components/AuditLogCard';
import { useAuthStore } from '@/stores/auth-store';

const AdminUserDetailPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t, formatDate } = useI18n();
  const currentUser = useAuthStore((state) => state.user);
  const { hasPermission } = usePermission();
  const canReadAuditLogs = hasPermission(PERMISSIONS.AUDIT_LOG_READ);
  const userQuery = useAdminUser(id);
  const rolesQuery = useAdminRoles();
  const auditQuery = useAdminAuditLogs({ targetId: id, limit: 20 }, canReadAuditLogs && Boolean(id));
  const updateMutation = useUpdateAdminUser();
  const restoreMutation = useRestoreAdminUser();
  const user = userQuery.data?.success ? userQuery.data.data : undefined;
  const roles = rolesQuery.data?.success ? rolesQuery.data.data : [];
  const [roleId, setRoleId] = useState('');

  useEffect(() => {
    if (user?.roleId) setRoleId(user.roleId);
  }, [user?.roleId]);

  const saveRole = async () => {
    if (!user || !roleId || roleId === user.roleId) return;
    try {
      const response = await updateMutation.mutateAsync({ id: user.id, data: { roleId } });
      if (!response.success) throw new Error(response.message);
      openSnackbar({ type: 'success', text: t('admin.userDetail.roleSuccess') });
    } catch (error) {
      setRoleId(user.roleId);
      openSnackbar({ type: 'error', text: getErrorMessage(error, t('admin.errors.updateUser')) });
    }
  };

  const restoreUser = async () => {
    if (!user) return;
    try {
      const response = await restoreMutation.mutateAsync(user.id);
      if (!response.success) throw new Error(response.message);
      openSnackbar({ type: 'success', text: t('admin.userDetail.restoreSuccess') });
    } catch (error) {
      openSnackbar({ type: 'error', text: getErrorMessage(error, t('admin.errors.restoreUser')) });
    }
  };

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t('admin.userDetail.title')} showBackIcon onBackClick={() => navigate('/admin/users')} />
      <main className="mx-auto w-full max-w-4xl space-y-5 px-4 pt-6">
        {userQuery.isLoading ? (
          <AdminSkeleton rows={3} />
        ) : userQuery.isError || !user ? (
          <Card className="text-center">
            <p className="text-clay-expense">{t('admin.errors.userDetail')}</p>
            <div className="mt-4 flex justify-center gap-3">
              <Button onClick={() => userQuery.refetch()}>{t('common.retry')}</Button>
              <Button variant="secondary" onClick={() => navigate('/admin/users')}>{t('admin.users.title')}</Button>
            </div>
          </Card>
        ) : (
          <>
            <Card>
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <Avatar
                  size="lg"
                  src={user.avatarUrl || ''}
                  positionX={user.avatarPositionX}
                  positionY={user.avatarPositionY}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="clay-title-h2 truncate">{user.fullName || user.email || t('admin.users.unnamed')}</h1>
                    <Badge type={user.deletedAt ? 'expense' : user.isActive ? 'income' : 'warning'}>
                      {user.deletedAt ? t('admin.users.deleted') : user.isActive ? t('admin.users.active') : t('admin.users.inactive')}
                    </Badge>
                  </div>
                  <p className="mt-1 break-all text-clay-text-muted">{user.email || '—'}</p>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-clay-text-muted">{t('admin.userDetail.phone')}</dt><dd className="font-semibold text-clay-text">{user.phoneNumber || '—'}</dd></div>
                    <div><dt className="text-clay-text-muted">{t('admin.userDetail.createdAt')}</dt><dd className="font-semibold text-clay-text">{formatDate(user.createdAt, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd></div>
                    <div><dt className="text-clay-text-muted">{t('admin.userDetail.updatedAt')}</dt><dd className="font-semibold text-clay-text">{formatDate(user.updatedAt, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd></div>
                    <div><dt className="text-clay-text-muted">ID</dt><dd className="break-all font-mono text-xs text-clay-text">{user.id}</dd></div>
                  </dl>
                </div>
              </div>
            </Card>

            <Card>
              <h2 className="clay-title-h3">{t('admin.userDetail.access')}</h2>
              <p className="mb-4 mt-1 text-sm text-clay-text-muted">{t('admin.userDetail.accessDescription')}</p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <Select
                  label={t('admin.users.role')}
                  value={roleId}
                  disabled={!hasPermission(PERMISSIONS.USER_UPDATE) || user.id === currentUser?.id || Boolean(user.deletedAt) || rolesQuery.isLoading}
                  options={roles.map((role) => ({ value: role.id, label: role.name }))}
                  onChange={(event) => setRoleId(event.target.value)}
                />
                <PermissionGate permission={PERMISSIONS.USER_UPDATE}>
                  <Button
                    className="sm:mb-0.5"
                    disabled={!roleId || roleId === user.roleId || user.id === currentUser?.id || updateMutation.isPending || Boolean(user.deletedAt)}
                    onClick={saveRole}
                  >
                    {t('common.save')}
                  </Button>
                </PermissionGate>
              </div>

              {user.deletedAt && (
                <PermissionGate permission={PERMISSIONS.USER_RESTORE}>
                  <div className="mt-5 border-t border-clay-text-muted/10 pt-5">
                    <p className="mb-3 text-sm text-clay-text-muted">{t('admin.userDetail.restoreDescription')}</p>
                    <Button disabled={restoreMutation.isPending} onClick={restoreUser}>{t('admin.userDetail.restore')}</Button>
                  </div>
                </PermissionGate>
              )}
            </Card>

            <PermissionGate permission={PERMISSIONS.AUDIT_LOG_READ}>
              <section aria-labelledby="user-audit-heading">
                <h2 id="user-audit-heading" className="clay-title-h3 mb-3">{t('admin.userDetail.history')}</h2>
                {auditQuery.isLoading ? (
                  <AdminSkeleton rows={2} />
                ) : auditQuery.isError ? (
                  <Card className="text-center">
                    <p className="text-clay-expense">{t('admin.errors.auditLogs')}</p>
                    <Button className="mt-4" onClick={() => auditQuery.refetch()}>{t('common.retry')}</Button>
                  </Card>
                ) : (auditQuery.data?.data.length ?? 0) === 0 ? (
                  <Card className="text-center text-clay-text-muted">{t('admin.audit.empty')}</Card>
                ) : (
                  <div className="space-y-3">{auditQuery.data?.data.map((log) => <AuditLogCard key={log.id} log={log} />)}</div>
                )}
              </section>
            </PermissionGate>
          </>
        )}
      </main>
    </Page>
  );
};

export default AdminUserDetailPage;
