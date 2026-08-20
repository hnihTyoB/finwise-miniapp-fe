import React, { useState, useMemo } from 'react';
import { Page, Header, useNavigate, useSnackbar } from 'zmp-ui';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rbacService } from '@/services/rbac.service';
import { Role, Permission, CreateRoleRequest, UpdateRoleRequest } from '@/types/auth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import {
  ShieldIcon,
  LockIcon,
  KeyIcon,
  PlusIcon,
  TrashIcon,
  EditIcon,
  CheckIcon,
  IconGradients,
} from '@/components/ui/icons';
import { usePermission } from '@/hooks/use-permission';
import { useI18n } from '@/i18n';
import { getErrorMessage } from '@/lib/error-message';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth-store';
import { PERMISSIONS } from '@/common/constants';

const ACTION_COLORS: Record<string, string> = {
  READ: 'bg-clay-info/15 text-clay-info border-clay-info/30',
  CREATE: 'bg-clay-income/15 text-clay-income border-clay-income/30',
  UPDATE: 'bg-clay-warning/15 text-clay-warning border-clay-warning/30',
  DELETE: 'bg-clay-expense/15 text-clay-expense border-clay-expense/30',
  EXECUTE: 'bg-clay-primary/15 text-clay-primary border-clay-primary/30',
  ASSIGN: 'bg-purple-500/15 text-purple-600 border-purple-500/30',
  USE: 'bg-indigo-500/15 text-indigo-600 border-indigo-500/30',
  MANAGE: 'bg-teal-500/15 text-teal-600 border-teal-500/30',
  EVALUATE: 'bg-amber-500/15 text-amber-600 border-amber-500/30',
};

const RolesPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const { t, formatDate } = useI18n();
  const { hasPermission } = usePermission();

  const canCreateRole = hasPermission(PERMISSIONS.ROLE_CREATE);
  const canUpdateRole = hasPermission(PERMISSIONS.ROLE_UPDATE);
  const canDeleteRole = hasPermission(PERMISSIONS.ROLE_DELETE);
  const canAssignPermissions = hasPermission(PERMISSIONS.ROLE_PERMISSION_ASSIGN);
  const canReadAuditLogs = hasPermission(PERMISSIONS.AUDIT_LOG_READ);

  const [activeTab, setActiveTab] = useState('roles');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMatrixModalOpen, setIsMatrixModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Forms state
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [editRoleName, setEditRoleName] = useState('');
  const [editRoleDesc, setEditRoleDesc] = useState('');
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([]);
  const [searchRoleQuery, setSearchRoleQuery] = useState('');

  // Queries
  const { data: rolesResponse, isLoading: rolesLoading, error: rolesError } = useQuery({
    queryKey: ['rbac-roles'],
    queryFn: () => rbacService.getRoles({ limit: 100 }),
  });

  const { data: permissionsResponse, isLoading: permissionsLoading } = useQuery({
    queryKey: ['rbac-permissions'],
    queryFn: () => rbacService.getPermissions(),
  });

  const { data: auditLogsResponse, isLoading: auditLoading } = useQuery({
    queryKey: ['rbac-audit-logs'],
    queryFn: () => rbacService.getAuditLogs({ limit: 50 }),
    enabled: activeTab === 'audit',
  });

  const roles = useMemo(() => rolesResponse?.data || [], [rolesResponse]);
  const permissions = useMemo(() => permissionsResponse?.data || [], [permissionsResponse]);

  // Group permissions by resource
  const permissionsByResource = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const p of permissions) {
      const list = map.get(p.resource) || [];
      list.push(p);
      map.set(p.resource, list);
    }
    return map;
  }, [permissions]);

  const filteredRoles = useMemo(() => {
    if (!searchRoleQuery.trim()) return roles;
    const q = searchRoleQuery.toLowerCase();
    return roles.filter(
      (r) => r.name.toLowerCase().includes(q) || (r.description && r.description.toLowerCase().includes(q))
    );
  }, [roles, searchRoleQuery]);

  // Mutations
  const createRoleMutation = useMutation({
    mutationFn: (data: CreateRoleRequest) => rbacService.createRole(data),
    onSuccess: () => {
      openSnackbar({ type: 'success', text: t('rbac.createSuccess') || 'Tạo vai trò thành công' });
      queryClient.invalidateQueries({ queryKey: ['rbac-roles'] });
      setIsCreateModalOpen(false);
      setNewRoleName('');
      setNewRoleDesc('');
    },
    onError: (err) => {
      openSnackbar({ type: 'error', text: getErrorMessage(err, 'Không thể tạo vai trò') });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRoleRequest }) =>
      rbacService.updateRole(id, data),
    onSuccess: () => {
      openSnackbar({ type: 'success', text: t('rbac.updateSuccess') || 'Cập nhật vai trò thành công' });
      queryClient.invalidateQueries({ queryKey: ['rbac-roles'] });
      setIsEditModalOpen(false);
    },
    onError: (err) => {
      openSnackbar({ type: 'error', text: getErrorMessage(err, 'Không thể cập nhật vai trò') });
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: (id: string) => rbacService.deleteRole(id),
    onSuccess: () => {
      openSnackbar({ type: 'success', text: t('rbac.deleteSuccess') || 'Xóa vai trò thành công' });
      queryClient.invalidateQueries({ queryKey: ['rbac-roles'] });
      setIsDeleteModalOpen(false);
      setSelectedRole(null);
    },
    onError: (err) => {
      openSnackbar({ type: 'error', text: getErrorMessage(err, 'Không thể xóa vai trò') });
    },
  });

  const assignPermissionsMutation = useMutation({
    mutationFn: ({ roleId, permissionIds }: { roleId: string; permissionIds: string[] }) =>
      rbacService.assignRolePermissions(roleId, { permissionIds }),
    onSuccess: async () => {
      openSnackbar({
        type: 'success',
        text: t('rbac.assignSuccess') || 'Cập nhật ma trận quyền thành công',
      });
      queryClient.invalidateQueries({ queryKey: ['rbac-roles'] });
      try {
        const meRes = await authService.getMe();
        if (meRes?.success && meRes?.data) {
          useAuthStore.getState().setUser(meRes.data);
        }
      } catch {
        // ignore
      }
      setIsMatrixModalOpen(false);
    },
    onError: (err) => {
      openSnackbar({ type: 'error', text: getErrorMessage(err, 'Không thể gán quyền hạn') });
    },
  });

  // Handlers
  const handleOpenMatrix = (role: Role) => {
    setSelectedRole(role);
    const existingPermIds = (role.rolePermissions || []).map((rp) => rp.permissionId || rp.permission?.id || '');
    setSelectedPermissionIds(existingPermIds.filter(Boolean));
    setIsMatrixModalOpen(true);
  };

  const handleOpenEdit = (role: Role) => {
    setSelectedRole(role);
    setEditRoleName(role.name);
    setEditRoleDesc(role.description || '');
    setIsEditModalOpen(true);
  };

  const handleOpenDelete = (role: Role) => {
    setSelectedRole(role);
    setIsDeleteModalOpen(true);
  };

  const togglePermission = (id: string) => {
    setSelectedPermissionIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleAllResourcePermissions = (resourcePermissions: Permission[]) => {
    const resIds = resourcePermissions.map((p) => p.id);
    const allSelected = resIds.every((id) => selectedPermissionIds.includes(id));
    if (allSelected) {
      setSelectedPermissionIds((prev) => prev.filter((id) => !resIds.includes(id)));
    } else {
      setSelectedPermissionIds((prev) => Array.from(new Set([...prev, ...resIds])));
    }
  };

  const handleSaveMatrix = () => {
    if (!selectedRole) return;
    assignPermissionsMutation.mutate({
      roleId: selectedRole.id,
      permissionIds: selectedPermissionIds,
    });
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    createRoleMutation.mutate({
      name: newRoleName.trim().toUpperCase(),
      description: newRoleDesc.trim() || undefined,
    });
  };

  const handleUpdateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    updateRoleMutation.mutate({
      id: selectedRole.id,
      data: {
        name: editRoleName.trim().toUpperCase() || undefined,
        description: editRoleDesc.trim() || undefined,
      },
    });
  };

  const tabs = [
    { key: 'roles', label: t('rbac.tabs.roles') || 'Vai trò & Quyền' },
    ...(canReadAuditLogs ? [{ key: 'audit', label: t('rbac.tabs.audit') || 'Nhật ký kiểm toán' }] : []),
  ];

  return (
    <Page className="page">
      <Header
        title={t('rbac.header') || 'Phân quyền & Vai trò'}
        showBackIcon={true}
        onBackClick={() => navigate('/')}
      />
      <IconGradients />

      <div className="flex flex-col gap-5 mt-4 pb-20">
        {/* Banner Header Card */}
        <Card className="flex items-center gap-4 py-4 bg-clay-surface border border-clay-highlight/60 shadow-clay-raised">
          <div className="p-3 bg-clay-primary/10 rounded-full text-clay-primary flex-none">
            <ShieldIcon size={32} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="clay-title-h2 text-clay-primary truncate">
              {t('rbac.title') || 'Quản lý Dynamic RBAC'}
            </h1>
            <p className="clay-caption">
              {t('rbac.subtitle') || 'Kiểm soát truy cập dựa trên vai trò & ma trận quyền hạn'}
            </p>
          </div>
        </Card>

        {/* Navigation Tabs */}
        {tabs.length > 1 && (
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        )}

        {/* ======================================================== */}
        {/* TAB 1: ROLES MANAGEMENT & PERMISSION MATRIX */}
        {/* ======================================================== */}
        {activeTab === 'roles' && (
          <div className="flex flex-col gap-4">
            {/* Action Bar: Search & Create */}
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Input
                  placeholder={t('rbac.searchRolePlaceholder') || 'Tìm kiếm vai trò...'}
                  value={searchRoleQuery}
                  onChange={(e) => setSearchRoleQuery(e.target.value)}
                  className="w-full"
                />
              </div>
              {canCreateRole && (
                <Button
                  variant="primary"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="flex items-center gap-1.5 flex-none"
                >
                  <PlusIcon size={18} />
                  <span>{t('rbac.createRole') || 'Thêm vai trò'}</span>
                </Button>
              )}
            </div>

            {/* Loading state */}
            {rolesLoading && (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse bg-clay-bg h-28 w-full rounded-clay-card border border-clay-highlight/30"></div>
                ))}
              </div>
            )}

            {/* Error state */}
            {rolesError && (
              <Card className="text-center py-6">
                <p className="text-clay-expense font-bold mb-2">
                  {t('rbac.loadFailed') || 'Không thể tải danh sách vai trò'}
                </p>
                <Button variant="secondary" onClick={() => queryClient.invalidateQueries({ queryKey: ['rbac-roles'] })}>
                  {t('common.retry') || 'Thử lại'}
                </Button>
              </Card>
            )}

            {/* Roles List Cards */}
            {!rolesLoading && !rolesError && (
              <div className="flex flex-col gap-3.5">
                {filteredRoles.map((role) => {
                  const permCount = role._count?.rolePermissions ?? role.rolePermissions?.length ?? 0;
                  const userCount = role._count?.users ?? 0;

                  return (
                    <Card
                      key={role.id}
                      className="flex flex-col gap-3 p-4 bg-clay-surface border border-clay-highlight/50 shadow-clay-card hover:shadow-clay-hover transition-all"
                    >
                      {/* Top row: Role Name, System Badge & Counts */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-baloo font-bold text-lg text-clay-text">
                            {role.name}
                          </h3>
                          {role.isSystem ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-clay-warning/15 text-clay-warning border border-clay-warning/30">
                              <LockIcon size={12} />
                              {t('rbac.systemRole') || 'Hệ thống'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-clay-info/15 text-clay-info border border-clay-info/30">
                              {t('rbac.customRole') || 'Tùy chỉnh'}
                            </span>
                          )}
                        </div>

                        {/* Counts badges */}
                        <div className="flex items-center gap-1.5 flex-none">
                          <Badge type="info">
                            {t('rbac.usersCount', { count: userCount }) || `${userCount} người dùng`}
                          </Badge>
                          <Badge type="primary">
                            {t('rbac.permsCount', { count: permCount }) || `${permCount} quyền`}
                          </Badge>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="clay-caption text-xs text-clay-text-muted">
                        {role.description || t('rbac.noDescription') || 'Chưa có mô tả cho vai trò này.'}
                      </p>

                      {/* Action buttons */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-clay-text-muted/10 flex-wrap">
                        <Button
                          variant="secondary"
                          onClick={() => handleOpenMatrix(role)}
                          className="text-xs py-1.5 px-3 flex items-center gap-1.5 bg-clay-primary/10 text-clay-primary"
                        >
                          <KeyIcon size={14} />
                          <span>{t('rbac.editMatrix') || 'Ma trận quyền'}</span>
                        </Button>

                        <div className="flex items-center gap-2">
                          {canUpdateRole && !role.isSystem && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(role)}
                              aria-label={t('common.edit') || 'Chỉnh sửa'}
                              className="p-1.5 text-clay-text-muted hover:text-clay-primary transition-colors rounded-full hover:bg-clay-bg"
                            >
                              <EditIcon size={16} />
                            </button>
                          )}
                          {canDeleteRole && !role.isSystem && (
                            <button
                              type="button"
                              onClick={() => handleOpenDelete(role)}
                              aria-label={t('common.delete') || 'Xóa'}
                              className="p-1.5 text-clay-text-muted hover:text-clay-expense transition-colors rounded-full hover:bg-clay-bg"
                            >
                              <TrashIcon size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}

                {filteredRoles.length === 0 && (
                  <Card className="text-center py-8">
                    <p className="clay-caption">{t('rbac.noRolesFound') || 'Không tìm thấy vai trò phù hợp.'}</p>
                  </Card>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: AUDIT LOGS VIEW */}
        {/* ======================================================== */}
        {activeTab === 'audit' && canReadAuditLogs && (
          <div className="flex flex-col gap-3">
            {auditLoading && (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse bg-clay-bg h-20 w-full rounded-clay-card"></div>
                ))}
              </div>
            )}

            {auditLogsResponse?.data && (
              <div className="flex flex-col gap-3">
                {auditLogsResponse.data.map((log) => (
                  <Card key={log.id} className="p-3.5 flex flex-col gap-1.5 border border-clay-highlight/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs px-2 py-0.5 rounded bg-clay-primary/10 text-clay-primary border border-clay-primary/20">
                        {log.action}
                      </span>
                      <span className="clay-caption text-[11px]">
                        {formatDate(log.createdAt, {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="text-xs text-clay-text">
                      <span className="text-clay-text-muted">{t('rbac.target') || 'Đối tượng'}:</span>{' '}
                      <span className="font-semibold">{log.targetType}</span> ({log.targetId || 'N/A'})
                    </div>
                    {log.ipAddress && (
                      <div className="clay-caption text-[11px]">
                        IP: {log.ipAddress}
                      </div>
                    )}
                  </Card>
                ))}

                {auditLogsResponse.data.length === 0 && (
                  <Card className="text-center py-8">
                    <p className="clay-caption">{t('rbac.noAuditLogs') || 'Chưa có bản ghi kiểm toán nào.'}</p>
                  </Card>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* MODAL: PERMISSION MATRIX EDITOR */}
      {/* ======================================================== */}
      <Modal
        isOpen={isMatrixModalOpen}
        onClose={() => setIsMatrixModalOpen(false)}
        title={`${t('rbac.matrixTitle') || 'Ma trận quyền hạn'}: ${selectedRole?.name || ''}`}
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="clay-caption text-xs">
              {t('rbac.selectedCount', { count: selectedPermissionIds.length }) ||
                `Đã chọn: ${selectedPermissionIds.length} quyền`}
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setIsMatrixModalOpen(false)}>
                {t('common.cancel') || 'Hủy'}
              </Button>
              {canAssignPermissions && (
                <Button
                  variant="primary"
                  onClick={handleSaveMatrix}
                  disabled={assignPermissionsMutation.isPending}
                >
                  {assignPermissionsMutation.isPending
                    ? t('common.saving') || 'Đang lưu...'
                    : t('common.save') || 'Lưu thay đổi'}
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-5 py-2 max-h-[60vh] overflow-y-auto pr-1">
          {permissionsLoading && (
            <p className="clay-caption text-center">{t('common.loading') || 'Đang tải quyền hạn...'}</p>
          )}

          {Array.from(permissionsByResource.entries()).map(([resource, resPermissions]) => {
            const allChecked = resPermissions.every((p) => selectedPermissionIds.includes(p.id));
            const someChecked = resPermissions.some((p) => selectedPermissionIds.includes(p.id));

            return (
              <div
                key={resource}
                className="bg-clay-bg/60 rounded-clay-md p-3.5 border border-clay-highlight/50 flex flex-col gap-2.5"
              >
                {/* Resource Title & Bulk Check */}
                <div className="flex items-center justify-between border-b border-clay-text-muted/10 pb-2">
                  <span className="font-baloo font-bold text-sm text-clay-primary">
                    {resource}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleAllResourcePermissions(resPermissions)}
                    className="text-[11px] font-bold text-clay-text-muted hover:text-clay-primary transition-colors"
                  >
                    {allChecked
                      ? t('rbac.uncheckAll') || 'Bỏ chọn tất cả'
                      : t('rbac.checkAll') || 'Chọn tất cả'}
                  </button>
                </div>

                {/* Permissions Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {resPermissions.map((perm) => {
                    const isChecked = selectedPermissionIds.includes(perm.id);
                    const actionClass = ACTION_COLORS[perm.action] || 'bg-clay-bg text-clay-text border-clay-highlight';

                    return (
                      <button
                        key={perm.id}
                        type="button"
                        onClick={() => togglePermission(perm.id)}
                        className={`flex items-center gap-2.5 p-2 rounded-clay-sm border text-left transition-all ${
                          isChecked
                            ? 'bg-clay-surface shadow-clay-pressed border-clay-primary'
                            : 'bg-clay-surface/50 border-clay-highlight/40 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded flex-none flex items-center justify-center border transition-colors ${
                            isChecked
                              ? 'bg-clay-primary text-clay-on-primary border-clay-primary'
                              : 'bg-clay-bg border-clay-text-muted/30'
                          }`}
                        >
                          {isChecked && <CheckIcon size={13} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${actionClass}`}>
                              {perm.action}
                            </span>
                            <span className="text-xs font-bold text-clay-text truncate">{perm.name}</span>
                          </div>
                          {perm.description && (
                            <p className="text-[11px] text-clay-text-muted line-clamp-1 mt-0.5">
                              {perm.description}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL: CREATE ROLE */}
      {/* ======================================================== */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title={t('rbac.createRoleTitle') || 'Thêm vai trò mới'}
      >
        <form onSubmit={handleCreateRole} className="flex flex-col gap-4 py-2">
          <Input
            label={t('rbac.roleNameLabel') || 'Tên vai trò (IN HOA)'}
            placeholder="VD: AUDITOR, SUPPORT_LEAD"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value.toUpperCase())}
            required
          />

          <Input
            label={t('rbac.roleDescLabel') || 'Mô tả vai trò'}
            placeholder="VD: Kiểm toán viên kiểm tra báo cáo và lịch sử giao dịch"
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-3">
            <Button variant="secondary" type="button" onClick={() => setIsCreateModalOpen(false)}>
              {t('common.cancel') || 'Hủy'}
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={createRoleMutation.isPending || !newRoleName.trim()}
            >
              {createRoleMutation.isPending
                ? t('common.creating') || 'Đang tạo...'
                : t('common.create') || 'Tạo vai trò'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL: EDIT ROLE */}
      {/* ======================================================== */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={t('rbac.editRoleTitle') || 'Chỉnh sửa vai trò'}
      >
        <form onSubmit={handleUpdateRole} className="flex flex-col gap-4 py-2">
          <Input
            label={t('rbac.roleNameLabel') || 'Tên vai trò'}
            value={editRoleName}
            onChange={(e) => setEditRoleName(e.target.value.toUpperCase())}
            disabled={selectedRole?.isSystem}
            required
          />

          <Input
            label={t('rbac.roleDescLabel') || 'Mô tả vai trò'}
            value={editRoleDesc}
            onChange={(e) => setEditRoleDesc(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-3">
            <Button variant="secondary" type="button" onClick={() => setIsEditModalOpen(false)}>
              {t('common.cancel') || 'Hủy'}
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={updateRoleMutation.isPending}
            >
              {updateRoleMutation.isPending
                ? t('common.saving') || 'Đang lưu...'
                : t('common.save') || 'Lưu'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ======================================================== */}
      {/* MODAL: DELETE ROLE CONFIRMATION */}
      {/* ======================================================== */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title={t('rbac.deleteRoleTitle') || 'Xác nhận xóa vai trò'}
      >
        <div className="flex flex-col gap-4 py-2">
          <p className="text-sm text-clay-text">
            {t('rbac.deleteConfirm', { name: selectedRole?.name || '' }) ||
              `Bạn có chắc chắn muốn xóa vai trò "${selectedRole?.name}" không? Thao tác này không thể hoàn tác.`}
          </p>

          <div className="flex justify-end gap-2 pt-3">
            <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>
              {t('common.cancel') || 'Hủy'}
            </Button>
            <Button
              variant="danger"
              onClick={() => selectedRole && deleteRoleMutation.mutate(selectedRole.id)}
              disabled={deleteRoleMutation.isPending}
            >
              {deleteRoleMutation.isPending
                ? t('common.deleting') || 'Đang xóa...'
                : t('common.delete') || 'Xóa vai trò'}
            </Button>
          </div>
        </div>
      </Modal>
    </Page>
  );
};

export default RolesPage;
