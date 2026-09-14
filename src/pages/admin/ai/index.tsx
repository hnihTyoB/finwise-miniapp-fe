import React, { useState } from 'react';
import { Header, Page, useNavigate, useSnackbar } from 'zmp-ui';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PermissionGate } from '@/components/shared/PermissionGate';
import {
  AIAssistantIcon,
  AlertTriangleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  EditIcon,
  IconGradients,
  LockIcon,
  RefreshIcon,
  ServerIcon,
  ShieldIcon,
} from '@/components/ui/icons';
import { PERMISSIONS } from '@/common/constants';
import { usePermission } from '@/hooks/use-permission';
import {
  useAiFeatureStatuses,
  useAiRateLimitConfig,
  useAiRequestLogs,
  useAiUsageSummary,
  useToggleAiFeature,
  useUpdateAiRateLimit,
} from '@/hooks/use-admin-ai';
import {
  AiFeatureStatus,
  AiFeatureStatusItem,
  AiRequestStatus,
} from '@/services/admin-ai.service';
import { useI18n } from '@/i18n';
import { getErrorMessage } from '@/lib/error-message';
import { AdminSkeleton } from '@/pages/admin/components/AdminSkeleton';

type TabType = 'status' | 'usage' | 'logs' | 'rate-limit';

export const AdminAiPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t, formatNumber, formatDate } = useI18n();
  const { hasPermission } = usePermission();
  const canUpdateConfig = hasPermission(PERMISSIONS.AI_CONFIG_UPDATE);
  const canReadUsage = hasPermission(PERMISSIONS.AI_USAGE_READ);

  const [activeTab, setActiveTab] = useState<TabType>('status');
  const [usagePeriod, setUsagePeriod] = useState<'today' | 'week' | 'month'>('today');

  // Filters for request logs
  const [filterFeature, setFilterFeature] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<AiRequestStatus | ''>('');
  const [logPage, setLogPage] = useState(1);

  // Rate limit editing
  const [rateLimitMax, setRateLimitMax] = useState(20);
  const [rateLimitWindowMinutes, setRateLimitWindowMinutes] = useState(15);
  const [rateLimitDirty, setRateLimitDirty] = useState(false);

  const statusQuery = useAiFeatureStatuses();
  const usageQuery = useAiUsageSummary(usagePeriod);
  const logsQuery = useAiRequestLogs({
    feature: filterFeature || undefined,
    status: filterStatus || undefined,
    page: logPage,
    limit: 15,
  });
  const rateLimitQuery = useAiRateLimitConfig();

  const toggleFeatureMutation = useToggleAiFeature();
  const updateRateLimitMutation = useUpdateAiRateLimit();

  // Sync rate limit
  React.useEffect(() => {
    if (rateLimitQuery.data?.data) {
      setRateLimitMax(rateLimitQuery.data.data.maxRequests);
      setRateLimitWindowMinutes(Math.round(rateLimitQuery.data.data.windowMs / 60000));
    }
  }, [rateLimitQuery.data]);

  const features = statusQuery.data?.data ?? [];
  const usage = usageQuery.data?.data;
  const logs = logsQuery.data?.data ?? [];
  const logsMeta = logsQuery.data?.meta;

  const handleToggleFeature = async (feature: AiFeatureStatusItem) => {
    try {
      await toggleFeatureMutation.mutateAsync({
        featureKey: feature.key,
        enabled: !feature.enabled,
      });
      openSnackbar({
        type: 'success',
        text: t('admin.ai.features.toggleSuccess') || 'Đã cập nhật trạng thái tính năng AI',
      });
    } catch (err: unknown) {
      openSnackbar({
        type: 'error',
        text: getErrorMessage(err, t('admin.ai.features.toggleError') || 'Chuyển đổi trạng thái tính năng AI thất bại'),
      });
    }
  };

  const handleSaveRateLimit = async () => {
    try {
      await updateRateLimitMutation.mutateAsync({
        maxRequests: Number(rateLimitMax),
        windowMs: Number(rateLimitWindowMinutes) * 60 * 1000,
      });
      setRateLimitDirty(false);
      openSnackbar({
        type: 'success',
        text: t('admin.ai.rateLimit.success') || 'Đã cập nhật giới hạn AI Rate Limit thành công',
      });
    } catch (err: unknown) {
      openSnackbar({
        type: 'error',
        text: getErrorMessage(err, t('admin.ai.rateLimit.error') || 'Cập nhật giới hạn thất bại'),
      });
    }
  };

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t('admin.ai.header')} showBackIcon onBackClick={() => navigate('/admin')} />
      <IconGradients />

      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 pt-6">
        {/* Banner */}
        <Card className="overflow-hidden bg-clay-primary/10">
          <div className="flex items-center gap-4">
            <div className="rounded-clay bg-clay-primary p-3 text-clay-on-primary shadow-clay-raised">
              <AIAssistantIcon size={28} />
            </div>
            <div>
              <h1 className="clay-title-h2 text-clay-text">{t('admin.ai.title')}</h1>
              <p className="text-sm text-clay-text-muted">{t('admin.ai.subtitle')}</p>
            </div>
          </div>
        </Card>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-clay-highlight/40 pb-2">
          {[
            { key: 'status', label: t('admin.ai.tabs.features') },
            ...(canReadUsage ? [{ key: 'usage', label: t('admin.ai.tabs.usage') }] : []),
            ...(canReadUsage ? [{ key: 'logs', label: t('admin.ai.tabs.logs') }] : []),
            { key: 'rate-limit', label: t('admin.ai.tabs.rateLimit') },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as TabType)}
              className={`rounded-clay px-4 py-2 text-xs font-bold transition-all ${
                activeTab === tab.key
                  ? 'bg-clay-primary text-clay-on-primary shadow-clay-raised'
                  : 'bg-clay-surface text-clay-text-muted hover:text-clay-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: FEATURE STATUS */}
        {activeTab === 'status' && (
          <section className="space-y-4">
            {statusQuery.isLoading ? (
              <AdminSkeleton rows={4} />
            ) : features.length === 0 ? (
              <Card className="text-center py-8 text-clay-text-muted">
                {t('admin.ai.features.empty')}
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {features.map((item) => (
                  <Card
                    key={item.key}
                    className={`flex flex-col justify-between space-y-4 border p-5 transition-all ${
                      item.status === 'ENABLED'
                        ? 'border-clay-income/30 bg-clay-surface'
                        : item.status === 'DEGRADED'
                          ? 'border-clay-warning/40 bg-clay-warning/5'
                          : 'border-clay-border/60 bg-clay-bg/60 opacity-80'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-baloo text-base font-bold text-clay-text">{item.name}</h3>
                          <span className="font-mono text-[11px] text-clay-primary">{item.settingKey}</span>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.status === 'ENABLED'
                              ? 'bg-clay-income/20 text-clay-income'
                              : item.status === 'DEGRADED'
                                ? 'bg-clay-warning/20 text-clay-warning'
                                : 'bg-clay-expense/20 text-clay-expense'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <p className="text-xs text-clay-text-muted leading-relaxed">{item.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-clay-highlight/30 pt-3">
                      <div className="text-[11px] text-clay-text-muted">
                        Provider: <strong className="text-clay-text uppercase">{item.provider}</strong>
                        {item.model && (
                          <span> • {t('admin.ai.features.modelLabel')} <strong className="text-clay-text font-mono">{item.model}</strong></span>
                        )}
                      </div>

                      {canUpdateConfig && (
                        <label className="relative inline-flex cursor-pointer items-center">
                          <input
                            type="checkbox"
                            disabled={toggleFeatureMutation.isPending}
                            className="peer sr-only"
                            checked={item.enabled}
                            onChange={() => handleToggleFeature(item)}
                          />
                          <div className="peer h-6 w-11 rounded-full bg-clay-border after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-clay-income peer-checked:after:translate-x-full shadow-inner" />
                        </label>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: USAGE & TOKENS */}
        {activeTab === 'usage' && (
          <section className="space-y-5">
            {/* Period Selector */}
            <div className="flex items-center justify-between">
              <h2 className="clay-title-h3 text-clay-text">{t('admin.ai.usage.tokenBreakdown')}</h2>
              <div className="flex rounded-clay border border-clay-border bg-clay-surface p-0.5">
                {[
                  { key: 'today', label: t('admin.ai.usage.periods.today') },
                  { key: 'week', label: t('admin.ai.usage.periods.week') },
                  { key: 'month', label: t('admin.ai.usage.periods.month') },
                ].map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setUsagePeriod(p.key as any)}
                    className={`rounded px-3 py-1 text-xs font-semibold transition-all ${
                      usagePeriod === p.key
                        ? 'bg-clay-primary text-clay-on-primary shadow-clay-raised'
                        : 'text-clay-text-muted hover:text-clay-text'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {usageQuery.isLoading ? (
              <AdminSkeleton rows={3} />
            ) : !usage ? (
              <Card className="text-center py-8 text-clay-expense">{t('admin.ai.usage.error')}</Card>
            ) : !usage.isUsageAvailable ? (
              <Card className="text-center py-10 space-y-2">
                <ClockIcon size={32} className="mx-auto text-clay-text-muted" />
                <h3 className="font-baloo text-base font-bold text-clay-text">{t('admin.ai.logs.empty')}</h3>
                <p className="text-xs text-clay-text-muted max-w-md mx-auto">
                  {t('admin.ai.usage.tokenBreakdown')}
                </p>
              </Card>
            ) : (
              <>
                {/* Metric KPIs */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Card className="p-4 text-center">
                    <p className="font-baloo text-3xl font-bold text-clay-primary">
                      {formatNumber(usage.totalRequests)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-clay-text-muted">{t('admin.ai.usage.totalRequests')}</p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="font-baloo text-3xl font-bold text-clay-income">
                      {usage.successRate}%
                    </p>
                    <p className="mt-1 text-xs font-semibold text-clay-text-muted">{t('admin.ai.usage.successRate')}</p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="font-baloo text-3xl font-bold text-clay-info">
                      {usage.avgLatencyMs} ms
                    </p>
                    <p className="mt-1 text-xs font-semibold text-clay-text-muted">{t('admin.ai.usage.avgLatency')}</p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="font-baloo text-3xl font-bold text-clay-warning">
                      {formatNumber(usage.totalTokens)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-clay-text-muted">{t('admin.ai.usage.totalTokens')}</p>
                  </Card>
                </div>

                {/* Token Detailed Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Card className="p-5 space-y-3">
                    <h3 className="clay-title-h3 text-clay-text">{t('admin.ai.usage.tokenBreakdown')}</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-clay-text-muted">{t('admin.ai.usage.promptTokens', { count: '' })}:</span>
                        <strong className="font-mono text-clay-text">{formatNumber(usage.promptTokens)}</strong>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-clay-text-muted">{t('admin.ai.usage.completionTokens', { count: '' })}:</span>
                        <strong className="font-mono text-clay-text">{formatNumber(usage.completionTokens)}</strong>
                      </div>
                      <div className="flex justify-between items-center text-xs pt-2 border-t border-clay-highlight/30">
                        <span className="font-semibold text-clay-text">{t('admin.ai.usage.totalTokens')}:</span>
                        <strong className="font-mono text-clay-primary text-sm font-bold">
                          {formatNumber(usage.totalTokens)}
                        </strong>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-5 space-y-3">
                    <h3 className="clay-title-h3 text-clay-text">{t('admin.ai.usage.latencyMetrics')}</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-clay-text-muted">{t('admin.ai.usage.avgLabel')}</span>
                        <strong className="text-clay-income font-bold">{usage.avgLatencyMs} ms</strong>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-clay-text-muted">Requests:</span>
                        <strong className="text-clay-text font-bold">{usage.successRequests} ok / {usage.failedRequests} fail</strong>
                      </div>
                      <div className="flex justify-between items-center text-xs pt-2 border-t border-clay-highlight/30">
                        <span className="text-clay-text-muted">Rate limit events:</span>
                        <strong className="text-clay-warning font-bold">{usage.rateLimitEvents}</strong>
                      </div>
                    </div>
                  </Card>
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 3: LOGS */}
        {activeTab === 'logs' && (
          <section className="space-y-4">
            <Card className="flex flex-wrap items-center gap-3 p-4">
              <select
                value={filterFeature}
                onChange={(e) => setFilterFeature(e.target.value)}
                className="rounded-clay border border-clay-border bg-clay-surface px-3 py-1.5 text-xs text-clay-text focus:outline-none"
              >
                <option value="">{t('admin.ai.logs.allFeatures')}</option>
                <option value="CHAT">CHAT</option>
                <option value="CATEGORIZE">CATEGORIZE</option>
                <option value="RECEIPT">RECEIPT</option>
                <option value="INSIGHTS">INSIGHTS</option>
                <option value="RECOMMENDATIONS">RECOMMENDATIONS</option>
                <option value="RATE_LIMIT">RATE_LIMIT</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="rounded-clay border border-clay-border bg-clay-surface px-3 py-1.5 text-xs text-clay-text focus:outline-none"
              >
                <option value="">{t('admin.ai.logs.allStatuses')}</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="FAILED">FAILED</option>
                <option value="RATE_LIMITED">RATE_LIMITED</option>
              </select>

              <Button
                variant="ghost"
                className="px-2.5 py-1.5 text-xs"
                onClick={() => logsQuery.refetch()}
                disabled={logsQuery.isFetching}
              >
                <RefreshIcon size={16} />
              </Button>
            </Card>

            {logsQuery.isLoading ? (
              <AdminSkeleton rows={5} />
            ) : logs.length === 0 ? (
              <Card className="text-center py-8 text-clay-text-muted">
                {t('admin.ai.logs.empty')}
              </Card>
            ) : (
              <div className="grid gap-3">
                {logs.map((log) => (
                  <Card key={log.id} className="p-4 space-y-2 border border-clay-highlight/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-clay-primary/10 px-2 py-0.5 text-xs font-bold text-clay-primary">
                          {log.feature}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-bold ${
                            log.status === 'SUCCESS'
                              ? 'bg-clay-income/20 text-clay-income'
                              : log.status === 'RATE_LIMITED'
                                ? 'bg-clay-warning/20 text-clay-warning'
                                : 'bg-clay-expense/20 text-clay-expense'
                          }`}
                        >
                          {log.status}
                        </span>
                        <span className="font-mono text-xs text-clay-text-muted">{log.model}</span>
                      </div>

                      <span className="text-[11px] text-clay-text-muted">
                        {log.createdAt ? formatDate(log.createdAt, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ''}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-clay-text-muted">
                      <div>
                        {t('admin.ai.logs.latency', { latency: log.latencyMs })}
                        {log.totalTokens !== null && (
                          <span> • {t('admin.ai.logs.tokens', { count: log.totalTokens })} ({log.promptTokens}+{log.completionTokens})</span>
                        )}
                      </div>
                      {log.userId && (
                        <span className="font-mono text-[11px] text-clay-text-muted">User: {log.userId.slice(0, 8)}...</span>
                      )}
                    </div>

                    {log.errorMessage && (
                      <div className="rounded bg-clay-expense/10 p-2 text-xs text-clay-expense font-mono">
                        {log.errorMessage}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: RATE LIMIT */}
        {activeTab === 'rate-limit' && (
          <section className="space-y-4">
            <Card className="space-y-5 p-6">
              <div>
                <h3 className="clay-title-h3 text-clay-text">{t('admin.ai.rateLimit.title')}</h3>
                <p className="text-xs text-clay-text-muted mt-1">
                  {t('admin.ai.rateLimit.subtitle')}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-clay-text mb-1">
                    {t('admin.ai.rateLimit.maxRequestsLabel')}
                  </label>
                  <input
                    type="number"
                    disabled={!canUpdateConfig}
                    className="w-full sm:w-64 rounded-clay border border-clay-border bg-clay-surface p-2 text-sm text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
                    value={rateLimitMax}
                    onChange={(e) => {
                      setRateLimitMax(Number(e.target.value));
                      setRateLimitDirty(true);
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-clay-text mb-1">
                    {t('admin.ai.rateLimit.windowSecondsLabel')}
                  </label>
                  <input
                    type="number"
                    disabled={!canUpdateConfig}
                    className="w-full sm:w-64 rounded-clay border border-clay-border bg-clay-surface p-2 text-sm text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
                    value={rateLimitWindowMinutes}
                    onChange={(e) => {
                      setRateLimitWindowMinutes(Number(e.target.value));
                      setRateLimitDirty(true);
                    }}
                  />
                </div>

                {/* Presets */}
                {canUpdateConfig && (
                  <div>
                    <label className="block text-[11px] font-semibold text-clay-text-muted mb-1.5">
                      {t('admin.ai.rateLimit.quickPresets')}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: '20 req / 15m', max: 20, win: 15 },
                        { label: '50 req / 15m', max: 50, win: 15 },
                        { label: '100 req / 60m', max: 100, win: 60 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setRateLimitMax(preset.max);
                            setRateLimitWindowMinutes(preset.win);
                            setRateLimitDirty(true);
                          }}
                          className="rounded bg-clay-bg px-2.5 py-1 text-xs text-clay-text border border-clay-border hover:bg-clay-surface"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {canUpdateConfig && rateLimitDirty && (
                <div className="flex justify-end pt-4 border-t border-clay-highlight/30">
                  <Button
                    variant="primary"
                    onClick={handleSaveRateLimit}
                    disabled={updateRateLimitMutation.isPending}
                  >
                    {updateRateLimitMutation.isPending ? t('admin.ai.rateLimit.saving') : t('admin.ai.rateLimit.save')}
                  </Button>
                </div>
              )}

            </Card>
          </section>
        )}
      </main>
    </Page>
  );
};

export default AdminAiPage;

