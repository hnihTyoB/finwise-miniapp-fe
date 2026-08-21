import React, { useMemo, useState } from 'react';
import { Header, Page, useNavigate } from 'zmp-ui';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { LocalizedDateInput } from '@/components/shared/LocalizedDateInput';
import { addCalendarDays, businessDateStartIso } from '@/lib/business-time';
import { useAdminAuditLogs } from '@/hooks/use-admin';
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
] as const;

function endOfBusinessDateIso(date: string): string {
  const nextDayStart = businessDateStartIso(addCalendarDays(date, 1));
  return new Date(new Date(nextDayStart).getTime() - 1).toISOString();
}

const AdminAuditLogsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, formatNumber } = useI18n();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [action, setAction] = useState('');
  const [targetType, setTargetType] = useState('');
  const [page, setPage] = useState(1);
  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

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
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t('admin.audit.title')} showBackIcon onBackClick={() => navigate('/admin')} />
      <main className="mx-auto w-full max-w-5xl space-y-5 px-4 pt-6">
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
      </main>
    </Page>
  );
};

export default AdminAuditLogsPage;
