import React from 'react';
import { Header, Page, useNavigate } from 'zmp-ui';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PermissionGate } from '@/components/shared/PermissionGate';
import {
  AIAssistantIcon,
  ChevronRightIcon,
  ClockIcon,
  IconGradients,
  KeyIcon,
  NotificationIcon,
  RoleIcon,
  SettingsIcon,
  ShieldIcon,
  UserIcon,
} from '@/components/ui/icons';
import { PERMISSIONS } from '@/common/constants';
import { usePermission } from '@/hooks/use-permission';
import { useAdminAuditLogs, useAdminStats } from '@/hooks/use-admin';
import { useI18n } from '@/i18n';
import { AdminSkeleton } from '@/pages/admin/components/AdminSkeleton';
import { AuditLogCard } from '@/pages/admin/components/AuditLogCard';

const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, formatNumber } = useI18n();
  const { hasPermission } = usePermission();
  const canReadAuditLogs = hasPermission(PERMISSIONS.AUDIT_LOG_READ);
  const statsQuery = useAdminStats();
  const auditQuery = useAdminAuditLogs({ limit: 5 }, canReadAuditLogs);

  const stats = statsQuery.data?.data;
  const kpis = stats ? [
    { label: t('admin.stats.totalUsers'), value: stats.totalUsers, tone: 'text-clay-primary' },
    { label: t('admin.stats.activeUsers'), value: stats.activeUsers, tone: 'text-clay-income' },
    { label: t('admin.stats.inactiveUsers'), value: stats.inactiveUsers, tone: 'text-clay-warning' },
    { label: t('admin.stats.totalRoles'), value: stats.totalRoles, tone: 'text-clay-info' },
  ] : [];

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t('admin.dashboard.title')} showBackIcon onBackClick={() => navigate('/')} />
      <IconGradients />
      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 pt-6">
        <Card className="overflow-hidden bg-clay-primary/10">
          <div className="flex items-center gap-4">
            <div className="rounded-clay bg-clay-primary p-3 text-clay-on-primary shadow-clay-raised">
              <ShieldIcon size={28} />
            </div>
            <div>
              <h1 className="clay-title-h2 text-clay-text">{t('admin.controlCenter')}</h1>
              <p className="text-sm text-clay-text-muted">{t('admin.manageUsersAndRoles')}</p>
            </div>
          </div>
        </Card>

        <section aria-labelledby="admin-kpi-heading">
          <h2 id="admin-kpi-heading" className="clay-title-h3 mb-3">{t('admin.dashboard.overview')}</h2>
          {statsQuery.isLoading ? (
            <AdminSkeleton rows={2} />
          ) : statsQuery.isError || !stats ? (
            <Card className="text-center">
              <p className="text-clay-expense">{t('admin.errors.stats')}</p>
              <Button className="mt-4" onClick={() => statsQuery.refetch()}>{t('common.retry')}</Button>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {kpis.map((kpi) => (
                <Card key={kpi.label} className="p-4 text-center">
                  <p className={`font-baloo text-3xl font-bold ${kpi.tone}`}>{formatNumber(kpi.value)}</p>
                  <p className="mt-1 text-xs font-semibold text-clay-text-muted">{kpi.label}</p>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="admin-actions-heading">
          <h2 id="admin-actions-heading" className="clay-title-h3 mb-3">{t('admin.dashboard.quickActions')}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => navigate('/admin/users')}
              className="flex items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-5 text-left shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed"
            >
              <span className="flex items-center gap-3"><UserIcon /><span className="font-baloo font-bold text-clay-text">{t('admin.actions.users')}</span></span>
              <ChevronRightIcon />
            </button>
            <PermissionGate permission={PERMISSIONS.ROLE_READ}>
              <button
                type="button"
                onClick={() => navigate('/admin/roles')}
                className="flex w-full items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-5 text-left shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed"
              >
                <span className="flex items-center gap-3"><RoleIcon /><span className="font-baloo font-bold text-clay-text">{t('admin.actions.roles')}</span></span>
                <ChevronRightIcon />
              </button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.AUDIT_LOG_READ}>
              <button
                type="button"
                onClick={() => navigate('/admin/audit-logs')}
                className="flex w-full items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-5 text-left shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed"
              >
                <span className="flex items-center gap-3"><ClockIcon /><span className="font-baloo font-bold text-clay-text">{t('admin.actions.auditLogs')}</span></span>
                <ChevronRightIcon />
              </button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.SYSTEM_CONFIG_READ}>
              <button
                type="button"
                onClick={() => navigate('/admin/settings')}
                className="flex w-full items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-5 text-left shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed"
              >
                <span className="flex items-center gap-3"><SettingsIcon /><span className="font-baloo font-bold text-clay-text">{t('admin.actions.settings')}</span></span>
                <ChevronRightIcon />
              </button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.NOTIFICATION_ADMIN_READ}>
              <button
                type="button"
                onClick={() => navigate('/admin/notifications')}
                className="flex w-full items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-5 text-left shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed"
              >
                <span className="flex items-center gap-3"><NotificationIcon /><span className="font-baloo font-bold text-clay-text">{t('admin.actions.notifications')}</span></span>
                <ChevronRightIcon />
              </button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.AI_ADMIN_READ}>
              <button
                type="button"
                onClick={() => navigate('/admin/ai')}
                className="flex w-full items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-5 text-left shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed"
              >
                <span className="flex items-center gap-3"><AIAssistantIcon /><span className="font-baloo font-bold text-clay-text">{t('admin.actions.ai')}</span></span>
                <ChevronRightIcon />
              </button>
            </PermissionGate>
            <PermissionGate permissions={[PERMISSIONS.API_KEY_READ, PERMISSIONS.WEBHOOK_READ]} mode="any">
              <button
                type="button"
                onClick={() => navigate('/admin/integrations')}
                className="flex w-full items-center justify-between rounded-clay-lg border border-clay-highlight/40 bg-clay-surface p-5 text-left shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed"
              >
                <span className="flex items-center gap-3"><KeyIcon /><span className="font-baloo font-bold text-clay-text">{t('admin.actions.integrations')}</span></span>
                <ChevronRightIcon />
              </button>
            </PermissionGate>

          </div>
        </section>


        <PermissionGate permission={PERMISSIONS.AUDIT_LOG_READ}>
          <section aria-labelledby="admin-activity-heading">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="admin-activity-heading" className="clay-title-h3">{t('admin.dashboard.recentActivity')}</h2>
              <Button variant="ghost" className="px-3 py-1 text-sm" onClick={() => navigate('/admin/audit-logs')}>
                {t('common.viewAll')}
              </Button>
            </div>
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
              <div className="space-y-3">
                {auditQuery.data?.data.map((log) => <AuditLogCard key={log.id} log={log} compact />)}
              </div>
            )}
          </section>
        </PermissionGate>
      </main>
    </Page>
  );
};

export default AdminDashboardPage;
