import React from 'react';
import { AuditLog } from '@/types/auth';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { useI18n } from '@/i18n';

interface AuditLogCardProps {
  log: AuditLog;
  compact?: boolean;
}

function normalizeState(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function formatState(value: unknown): string {
  if (value === undefined || value === null) return '—';
  const normalized = normalizeState(value);
  if (typeof normalized === 'string') return normalized;
  return JSON.stringify(normalized, null, 2) ?? String(normalized);
}

function humanizeCode(value: string): string {
  return value.toLowerCase().split('_').map((part) =>
    part ? `${part.charAt(0).toUpperCase()}${part.slice(1)}` : part,
  ).join(' ');
}

export const AuditLogCard: React.FC<AuditLogCardProps> = ({ log, compact = false }) => {
  const { t, formatDate } = useI18n();

  return (
    <Card className={compact ? 'p-4' : 'p-5'}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge type="info">{humanizeCode(log.action)}</Badge>
            <Badge type="primary">{log.targetType}</Badge>
          </div>
          <p className="break-all text-xs text-clay-text-muted">
            {t('admin.audit.target')}: {log.targetLabel || log.targetId || '—'}
          </p>
        </div>
        <time className="text-xs font-semibold text-clay-text-muted" dateTime={log.createdAt}>
          {formatDate(log.createdAt, {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
          })}
        </time>
      </div>

      {!compact && (
        <details className="mt-4 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
          <summary className="cursor-pointer select-none font-baloo font-semibold text-clay-primary">
            {t('admin.audit.viewChanges')}
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-clay-text-muted">
                {t('admin.audit.previousState')}
              </p>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-clay-sm bg-clay-surface p-3 text-xs text-clay-text">
                {formatState(log.previousState)}
              </pre>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-clay-text-muted">
                {t('admin.audit.newState')}
              </p>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-clay-sm bg-clay-surface p-3 text-xs text-clay-text">
                {formatState(log.newState)}
              </pre>
            </div>
          </div>
          <div className="mt-3 space-y-1 text-xs text-clay-text-muted">
            <p>{t('admin.audit.actor')}: {log.actorEmail || log.actorId || t('admin.audit.system')}</p>
            {log.ipAddress && <p>{t('admin.audit.ipAddress')}: {log.ipAddress}</p>}
            {log.userAgent && <p className="break-all">{t('admin.audit.userAgent')}: {log.userAgent}</p>}
          </div>
        </details>
      )}
    </Card>
  );
};
