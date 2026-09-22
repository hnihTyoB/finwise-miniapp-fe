import React, { useDeferredValue, useMemo, useState } from 'react';
import { Header, Page, useNavigate, useSnackbar } from 'zmp-ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { IconGradients } from '@/components/ui/icons';
import { PERMISSIONS } from '@/common/constants';
import {
  useAdminRoles,
  useAdminUsers,
  useCreateAdminUser,
  useDeleteAdminUser,
  useUpdateAdminUser,
} from '@/hooks/use-admin';
import { useI18n } from '@/i18n';
import { getErrorMessage } from '@/lib/error-message';
import { useAuthStore } from '@/stores/auth-store';
import { AdminUser } from '@/types/admin';
import { AdminSkeleton } from '@/pages/admin/components/AdminSkeleton';

const PAGE_SIZE = 10;

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^a-zA-Z0-9]/),
  roleId: z.string().min(1),
});

type CreateUserForm = z.infer<typeof createUserSchema>;
type PendingAction = { kind: 'status' | 'delete'; user: AdminUser } | null;

const AdminUsersPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t, formatDate, formatNumber } = useI18n();
  const currentUser = useAuthStore((state) => state.user);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search.trim());
  const [roleName, setRoleName] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  React.useEffect(() => {
    setPage(1);
  }, [deferredSearch, roleName, activeFilter]);

  const listParams = useMemo(() => ({
    ...(deferredSearch.includes('@')
      ? { email: deferredSearch }
      : deferredSearch ? { fullName: deferredSearch } : {}),
    roleName: roleName || undefined,
    isActive: activeFilter === '' ? undefined : activeFilter === 'active',
    page,
    limit: PAGE_SIZE,
  }), [activeFilter, deferredSearch, page, roleName]);

  const usersQuery = useAdminUsers(listParams);
  const rolesQuery = useAdminRoles();
  const createMutation = useCreateAdminUser();
  const updateMutation = useUpdateAdminUser();
  const deleteMutation = useDeleteAdminUser();
  const users = usersQuery.data?.success ? usersQuery.data.data : [];
  const meta = usersQuery.data?.meta;
  const roles = rolesQuery.data?.success ? rolesQuery.data.data : [];

  const createForm = useForm<CreateUserForm>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { email: '', password: '', roleId: '' },
  });

  const roleOptions = [
    { value: '', label: t('common.all') },
    ...roles.map((role) => ({ value: role.name, label: role.name })),
  ];
  const createRoleOptions = [
    { value: '', label: t('admin.users.selectRole') },
    ...roles.map((role) => ({ value: role.id, label: role.name })),
  ];

  const handleCreate = createForm.handleSubmit(async (values) => {
    try {
      const response = await createMutation.mutateAsync(values);
      if (!response.success) throw new Error(response.message);
      openSnackbar({ type: 'success', text: t('admin.users.createSuccess') });
      setIsCreateOpen(false);
      createForm.reset();
    } catch (error) {
      openSnackbar({ type: 'error', text: getErrorMessage(error, t('admin.errors.createUser')) });
    }
  });

  const confirmAction = async () => {
    if (!pendingAction) return;
    try {
      if (pendingAction.kind === 'status') {
        const response = await updateMutation.mutateAsync({
          id: pendingAction.user.id,
          data: { isActive: !pendingAction.user.isActive },
        });
        if (!response.success) throw new Error(response.message);
        openSnackbar({ type: 'success', text: t('admin.users.statusSuccess') });
      } else {
        const response = await deleteMutation.mutateAsync(pendingAction.user.id);
        if (!response.success) throw new Error(response.message);
        openSnackbar({ type: 'success', text: t('admin.users.deleteSuccess') });
      }
      setPendingAction(null);
    } catch (error) {
      openSnackbar({
        type: 'error',
        text: getErrorMessage(error, pendingAction.kind === 'delete' ? t('admin.errors.deleteUser') : t('admin.errors.updateUser')),
      });
    }
  };

  return (
    <Page className="page">
      <Header title={t('admin.users.title')} showBackIcon onBackClick={() => navigate('/admin')} />
      <IconGradients />
      <main className="mx-auto mt-4 flex w-full max-w-5xl flex-col gap-5 pb-12">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="clay-title-h2">{t('admin.users.heading')}</h1>
              <p className="mt-1 text-sm text-clay-text-muted">{t('admin.users.description')}</p>
            </div>
            <PermissionGate permission={PERMISSIONS.USER_CREATE}>
              <Button onClick={() => setIsCreateOpen(true)}>{t('admin.users.create')}</Button>
            </PermissionGate>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Input
              label={t('admin.users.search')}
              value={search}
              placeholder={t('admin.users.searchPlaceholder')}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            />
            <Select
              label={t('admin.users.roleFilter')}
              value={roleName}
              options={roleOptions}
              onChange={(event) => { setRoleName(event.target.value); setPage(1); }}
            />
            <Select
              label={t('admin.users.statusFilter')}
              value={activeFilter}
              options={[
                { value: '', label: t('common.all') },
                { value: 'active', label: t('admin.users.active') },
                { value: 'inactive', label: t('admin.users.inactive') },
              ]}
              onChange={(event) => { setActiveFilter(event.target.value); setPage(1); }}
            />
          </div>
        </Card>

        {usersQuery.isLoading ? (
          <AdminSkeleton rows={4} />
        ) : usersQuery.isError || !usersQuery.data?.success ? (
          <Card className="text-center">
            <p className="text-clay-expense">{t('admin.errors.users')}</p>
            <Button className="mt-4" onClick={() => usersQuery.refetch()}>{t('common.retry')}</Button>
          </Card>
        ) : users.length === 0 ? (
          <Card className="text-center text-clay-text-muted">{t('admin.users.empty')}</Card>
        ) : (
          <section className={`space-y-3 transition-opacity duration-200 ${usersQuery.isFetching ? 'opacity-60' : ''}`} aria-label={t('admin.users.list')}>
            <p className="px-1 text-sm text-clay-text-muted">
              {t('admin.users.resultCount', { count: formatNumber(meta?.total ?? users.length) })}
            </p>
            {users.map((user) => {
              const isCurrentUser = user.id === currentUser?.id;
              return (
                <Card key={user.id} className="p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <Avatar
                      size="sm"
                      src={user.avatarUrl || ''}
                      positionX={user.avatarPositionX}
                      positionY={user.avatarPositionY}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-baloo text-lg font-bold text-clay-text">{user.fullName || user.email || t('admin.users.unnamed')}</h2>
                        {isCurrentUser && <Badge type="info">{t('admin.users.you')}</Badge>}
                      </div>
                      <p className="truncate text-sm text-clay-text-muted">{user.email || '—'}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge type="primary">{user.role?.name || '—'}</Badge>
                        <Badge type={user.isActive ? 'income' : 'warning'}>
                          {user.isActive ? t('admin.users.active') : t('admin.users.inactive')}
                        </Badge>
                        <span className="text-xs text-clay-text-muted">{t('admin.users.joined')} {formatDate(user.createdAt, { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-clay-text-muted/10 pt-4">
                    <Button variant="secondary" className="px-4 py-2 text-sm" onClick={() => navigate(`/admin/users/${user.id}`)}>
                      {t('common.viewDetails')}
                    </Button>
                    <PermissionGate permission={PERMISSIONS.USER_UPDATE}>
                      <Button
                        variant="ghost"
                        className="px-4 py-2 text-sm"
                        disabled={isCurrentUser}
                        onClick={() => setPendingAction({ kind: 'status', user })}
                      >
                        {user.isActive ? t('admin.users.deactivate') : t('admin.users.activate')}
                      </Button>
                    </PermissionGate>
                    <PermissionGate permission={PERMISSIONS.USER_DELETE}>
                      <Button
                        variant="ghost"
                        className="px-4 py-2 text-sm text-clay-expense"
                        disabled={isCurrentUser}
                        onClick={() => setPendingAction({ kind: 'delete', user })}
                      >
                        {t('common.delete')}
                      </Button>
                    </PermissionGate>
                  </div>
                </Card>
              );
            })}
          </section>
        )}

        {(meta?.totalPages ?? 0) > 1 && (
          <nav className="flex items-center justify-center gap-3" aria-label={t('common.pagination')}>
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>{t('common.previous')}</Button>
            <span className="font-semibold text-clay-text">{page} / {meta?.totalPages}</span>
            <Button variant="secondary" disabled={page >= (meta?.totalPages ?? 1)} onClick={() => setPage((current) => current + 1)}>{t('common.next')}</Button>
          </nav>
        )}
      </main>

      <Modal
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        title={pendingAction?.kind === 'delete' ? t('admin.users.deleteTitle') : t('admin.users.statusTitle')}
        footer={<>
          <Button variant="ghost" onClick={() => setPendingAction(null)}>{t('common.cancel')}</Button>
          <Button
            disabled={updateMutation.isPending || deleteMutation.isPending}
            onClick={confirmAction}
            className={pendingAction?.kind === 'delete' ? 'bg-clay-expense' : ''}
          >
            {t('common.confirm')}
          </Button>
        </>}
      >
        <p>
          {pendingAction?.kind === 'delete'
            ? t('admin.users.deleteConfirm', { name: pendingAction.user.fullName || pendingAction.user.email || '' })
            : t('admin.users.statusConfirm', {
                action: pendingAction?.user.isActive ? t('admin.users.deactivate').toLowerCase() : t('admin.users.activate').toLowerCase(),
                name: pendingAction?.user.fullName || pendingAction?.user.email || '',
              })}
        </p>
      </Modal>

      <Modal
        isOpen={isCreateOpen}
        onClose={() => { setIsCreateOpen(false); createForm.reset(); }}
        title={t('admin.users.createTitle')}
        footer={<>
          <Button variant="ghost" onClick={() => { setIsCreateOpen(false); createForm.reset(); }}>{t('common.cancel')}</Button>
          <Button type="submit" form="admin-create-user-form" disabled={createMutation.isPending}>{t('common.create')}</Button>
        </>}
      >
        <form id="admin-create-user-form" className="space-y-4" onSubmit={handleCreate}>
          <Input
            label={t('admin.users.email')}
            type="email"
            autoComplete="off"
            error={createForm.formState.errors.email ? t('admin.users.emailError') : undefined}
            {...createForm.register('email')}
          />
          <Input
            label={t('admin.users.password')}
            type="password"
            autoComplete="new-password"
            error={createForm.formState.errors.password ? t('admin.users.passwordError') : undefined}
            {...createForm.register('password')}
          />
          <Select
            label={t('admin.users.role')}
            options={createRoleOptions}
            error={createForm.formState.errors.roleId ? t('admin.users.roleError') : undefined}
            {...createForm.register('roleId')}
          />
        </form>
      </Modal>
    </Page>
  );
};

export default AdminUsersPage;
