import React, { useMemo, useState } from 'react';
import { Header, Page, useNavigate, useSnackbar } from 'zmp-ui';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { IconGradients } from '@/components/ui/icons';
import { LocalizedDateInput } from '@/components/shared/LocalizedDateInput';
import { addCalendarDays, businessDateStartIso } from '@/lib/business-time';
import { useAdminAuditLogs, useArchiveCleanupAuditLogs } from '@/hooks/use-admin';
import { useI18n } from '@/i18n';
import { AdminSkeleton } from '@/pages/admin/components/AdminSkeleton';
import { AuditLogCard } from '@/pages/admin/components/AuditLogCard';

const PAGE_SIZE = 10;
const AUDIT_ACTIONS = [
  'ROLE_CREATE',
  'ROLE_UPDATE',
  'ROLE_DELETE',
  'ROLE_PERMISSIONS_ASSIGN',
  'ROLE_PERMISSION_REMOVE',
  'USER_ROLE_UPDATE',
  'USER_ACTIVATE',
  'USER_DEACTIVATE',
  'USER_DELETE',
  'USER_RESTORE',
  'AUDIT_LOGS_ARCHIVE_CLEANUP',
] as const;

function endOfBusinessDateIso(date: string): string {
  const nextDayStart = businessDateStartIso(addCalendarDays(date, 1));
  return new Date(new Date(nextDayStart).getTime() - 1).toISOString();
}

const AdminAuditLogsPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t, formatNumber } = useI18n();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [action, setAction] = useState('');
  const [targetType, setTargetType] = useState('');
  const [page, setPage] = useState(1);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const archiveMutation = useArchiveCleanupAuditLogs();

  const handleArchiveCleanup = async () => {
    try {
      const res = await archiveMutation.mutateAsync(30);
      setIsConfirmOpen(false);
      if (res.data?.archivedCount && res.data.archivedCount > 0) {
        openSnackbar({
          type: 'success',
          text: t('admin.audit.archiveCleanupSuccess', { count: res.data.archivedCount }),
        });
      } else {
        openSnackbar({
          type: 'info',
          text: t('admin.audit.archiveCleanupNoLogs'),
        });
      }
    } catch {
      openSnackbar({
        type: 'error',
        text: t('admin.audit.archiveCleanupFailed'),
      });
    }
  };

  const params = useMemo(() => ({
    dateFrom: dateFrom ? businessDateStartIso(dateFrom) : undefined,
    dateTo: dateTo ? endOfBusinessDateIso(dateTo) : undefined,
    action: action.trim() || undefined,
    targetType: targetType || undefined,
    page,
    limit: PAGE_SIZE,
  }), [action, dateFrom, dateTo, page, targetType]);

  const auditQuery = useAdminAuditLogs(params, !invalidRange);
  const meta = auditQuery.data?.meta;

  const resetFilters = () => {
    setDateFrom('');
    setDateTo('');
    setAction('');
    setTargetType('');
    setPage(1);
  };

  return (
    <Page className="page">
      <Header title={t('admin.audit.title')} showBackIcon onBackClick={() => navigate('/admin')} />
      <IconGradients />
      <main className="mx-auto mt-4 flex w-full max-w-5xl flex-col gap-5 pb-12">
        {/* Retention Policy Banner */}
        <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-clay-info/30 bg-clay-info/10 p-4 shadow-clay-raised">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-clay-info/20 text-clay-info shadow-clay-sm">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="space-y-0.5">
              <p className="font-semibold text-sm text-clay-text">
                {t('admin.audit.title')} — 30 ngày
              </p>
              <p className="text-xs text-clay-text-muted leading-relaxed">
                {t('admin.audit.retentionPolicyNotice')}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            className="text-xs whitespace-nowrap self-end sm:self-center px-3 py-2"
            disabled={archiveMutation.isPending}
            onClick={() => setIsConfirmOpen(true)}
          >
            {archiveMutation.isPending
              ? t('admin.audit.archiveCleanupProcessing')
              : t('admin.audit.archiveCleanupBtn')}
          </Button>
        </Card>

        <Card>
          <h1 className="clay-title-h2">{t('admin.audit.heading')}</h1>
          <p className="mt-1 text-sm text-clay-text-muted">{t('admin.audit.description')}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <LocalizedDateInput
              label={t('admin.audit.dateFrom')}
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => { setDateFrom(event.target.value); setPage(1); }}
            />
            <LocalizedDateInput
              label={t('admin.audit.dateTo')}
              value={dateTo}
              min={dateFrom || undefined}
              error={invalidRange ? t('admin.audit.invalidRange') : undefined}
              onChange={(event) => { setDateTo(event.target.value); setPage(1); }}
            />
            <Select
              label={t('admin.audit.action')}
              value={action}
              options={[
                { value: '', label: t('common.all') },
                ...AUDIT_ACTIONS.map((value) => ({
                  value,
                  label: t(`admin.audit.actions.${value}`),
                })),
              ]}
              onChange={(event) => { setAction(event.target.value); setPage(1); }}
            />
            <Select
              label={t('admin.audit.targetType')}
              value={targetType}
              options={[
                { value: '', label: t('common.all') },
                { value: 'USER', label: t('admin.audit.targets.user') },
                { value: 'ROLE', label: t('admin.audit.targets.role') },
                { value: 'PERMISSION', label: t('admin.audit.targets.permission') },
              ]}
              onChange={(event) => { setTargetType(event.target.value); setPage(1); }}
            />
          </div>
          <Button variant="ghost" className="mt-4 px-3 py-1 text-sm" onClick={resetFilters}>
            {t('common.reset')}
          </Button>
        </Card>

        {invalidRange ? null : auditQuery.isLoading ? (
          <AdminSkeleton rows={3} />
        ) : auditQuery.isError ? (
          <Card className="text-center">
            <p className="text-clay-expense">{t('admin.errors.auditLogs')}</p>
            <Button className="mt-4" onClick={() => auditQuery.refetch()}>{t('common.retry')}</Button>
          </Card>
        ) : (auditQuery.data?.data.length ?? 0) === 0 ? (
          <Card className="text-center text-clay-text-muted">{t('admin.audit.empty')}</Card>
        ) : (
          <div className="space-y-3">
            <p className="px-1 text-sm text-clay-text-muted">
              {t('admin.audit.resultCount', { count: formatNumber(meta?.total ?? auditQuery.data?.data.length ?? 0) })}
            </p>
            {auditQuery.data?.data.map((log) => <AuditLogCard key={log.id} log={log} />)}
          </div>
        )}

        {!invalidRange && (meta?.totalPages ?? 0) > 1 && (
          <nav className="flex items-center justify-center gap-3" aria-label={t('common.pagination')}>
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
              {t('common.previous')}
            </Button>
            <span className="font-semibold text-clay-text">{page} / {meta?.totalPages}</span>
            <Button variant="secondary" disabled={page >= (meta?.totalPages ?? 1)} onClick={() => setPage((current) => current + 1)}>
              {t('common.next')}
            </Button>
          </nav>
        )}

        <Modal
          isOpen={isConfirmOpen}
          onClose={() => setIsConfirmOpen(false)}
          title={t('admin.audit.archiveCleanupConfirmTitle')}
          footer={
            <>
              <Button variant="ghost" onClick={() => setIsConfirmOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                variant="primary"
                disabled={archiveMutation.isPending}
                onClick={handleArchiveCleanup}
              >
                {archiveMutation.isPending
                  ? t('admin.audit.archiveCleanupProcessing')
                  : t('admin.audit.archiveCleanupBtn')}
              </Button>
            </>
          }
        >
          <p className="text-sm text-clay-text-muted leading-relaxed">
            {t('admin.audit.archiveCleanupConfirmDesc')}
          </p>
        </Modal>
      </main>
    </Page>
  );
};

export default AdminAuditLogsPage;
