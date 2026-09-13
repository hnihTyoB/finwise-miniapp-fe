import React, { useState } from 'react';
import { Header, Page, useNavigate, useSnackbar } from 'zmp-ui';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PermissionGate } from '@/components/shared/PermissionGate';
import {
  AlertTriangleIcon,
  CheckIcon,
  CloseIcon,
  EditIcon,
  IconGradients,
  NotificationIcon,
  RefreshIcon,
  SendIcon,
} from '@/components/ui/icons';
import { PERMISSIONS } from '@/common/constants';
import { usePermission } from '@/hooks/use-permission';
import {
  useNotificationChannels,
  useNotificationDeliveries,
  useNotificationOverview,
  useNotificationTemplates,
  useRetryNotificationDelivery,
  useUpdateNotificationChannels,
  useUpdateNotificationTemplate,
} from '@/hooks/use-admin-notifications';
import {
  AdminDeliveryItem,
  AdminTemplateItem,
  NotificationChannel,
  NotificationDeliveryStatus,
} from '@/services/admin-notification.service';
import { useI18n } from '@/i18n';
import { getErrorMessage } from '@/lib/error-message';
import { AdminSkeleton } from '@/pages/admin/components/AdminSkeleton';

function extractTemplateVariables(item?: { titleTemplate?: string; bodyTemplate?: string; variables?: string[] } | null): string[] {
  if (!item) return [];
  if (Array.isArray(item.variables) && item.variables.length > 0) {
    return item.variables;
  }
  const text = `${item.titleTemplate || ''} ${item.bodyTemplate || ''}`;
  const matches = text.match(/\{\{([a-zA-Z0-9_]+)\}\}/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((m) => m.replace(/[{}]/g, ''))));
}

type TabType = 'overview' | 'deliveries' | 'templates' | 'channels';

export const AdminNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t, formatNumber, formatDate } = useI18n();
  const { hasPermission } = usePermission();
  const canRetry = hasPermission(PERMISSIONS.NOTIFICATION_RETRY);
  const canUpdateTemplate = hasPermission(PERMISSIONS.NOTIFICATION_TEMPLATE_UPDATE);
  const canUpdateConfig = hasPermission(PERMISSIONS.NOTIFICATION_CONFIG_UPDATE);

  const [activeTab, setActiveTab] = useState<TabType>('overview');

  // Filters for deliveries
  const [filterChannel, setFilterChannel] = useState<NotificationChannel | ''>('');
  const [filterStatus, setFilterStatus] = useState<NotificationDeliveryStatus | ''>('');
  const [searchDelivery, setSearchDelivery] = useState('');
  const [deliveryPage, setDeliveryPage] = useState(1);

  React.useEffect(() => {
    setDeliveryPage(1);
  }, [filterChannel, filterStatus, searchDelivery]);

  // Template editing
  const [selectedTemplate, setSelectedTemplate] = useState<AdminTemplateItem | null>(null);
  const [editTitleTemplate, setEditTitleTemplate] = useState('');
  const [editBodyTemplate, setEditBodyTemplate] = useState('');
  const [editTemplateActive, setEditTemplateActive] = useState(true);

  // Channel toggles
  const [channelConfigState, setChannelConfigState] = useState({
    inAppEnabled: true,
    emailEnabled: true,
    zaloEnabled: false,
    pushEnabled: false,
  });

  const overviewQuery = useNotificationOverview();
  const deliveriesQuery = useNotificationDeliveries({
    channel: filterChannel || undefined,
    status: filterStatus || undefined,
    search: searchDelivery.trim() || undefined,
    page: deliveryPage,
    limit: 15,
  });
  const templatesQuery = useNotificationTemplates();
  const channelsQuery = useNotificationChannels();

  const retryMutation = useRetryNotificationDelivery();
  const updateTemplateMutation = useUpdateNotificationTemplate();
  const updateChannelsMutation = useUpdateNotificationChannels();

  // Sync channels query state
  React.useEffect(() => {
    if (channelsQuery.data?.data) {
      setChannelConfigState(channelsQuery.data.data);
    }
  }, [channelsQuery.data]);

  const overview = overviewQuery.data?.data;
  const deliveries = deliveriesQuery.data?.data ?? [];
  const deliveriesMeta = deliveriesQuery.data?.meta;
  const templates = templatesQuery.data?.data ?? [];

  const handleRetry = async (deliveryId: string) => {
    try {
      await retryMutation.mutateAsync(deliveryId);
      openSnackbar({
        type: 'success',
        text: t('admin.notifications.deliveries.retrySuccess') || 'Đang gửi lại thông báo',
      });
    } catch (err: unknown) {
      openSnackbar({
        type: 'error',
        text: getErrorMessage(err, t('admin.notifications.deliveries.retryError') || 'Thử lại gửi thông báo thất bại'),
      });
    }
  };

  const handleOpenEditTemplate = (tmpl: AdminTemplateItem) => {
    setSelectedTemplate(tmpl);
    setEditTitleTemplate(tmpl.titleTemplate);
    setEditBodyTemplate(tmpl.bodyTemplate);
    setEditTemplateActive(tmpl.isActive);
  };

  const handleSaveTemplate = async () => {
    if (!selectedTemplate) return;
    try {
      await updateTemplateMutation.mutateAsync({
        id: selectedTemplate.id,
        data: {
          titleTemplate: editTitleTemplate,
          bodyTemplate: editBodyTemplate,
          isActive: editTemplateActive,
        },
      });
      setSelectedTemplate(null);
      openSnackbar({
        type: 'success',
        text: t('admin.notifications.templates.success') || 'Cập nhật mẫu thông báo thành công',
      });
    } catch (err: unknown) {
      openSnackbar({
        type: 'error',
        text: getErrorMessage(err, t('admin.notifications.templates.error') || 'Cập nhật mẫu thông báo thất bại'),
      });
    }
  };

  const handleToggleChannel = async (key: 'inAppEnabled' | 'emailEnabled' | 'zaloEnabled' | 'pushEnabled', value: boolean) => {
    setChannelConfigState((prev) => ({ ...prev, [key]: value }));
    try {
      await updateChannelsMutation.mutateAsync({ [key]: value });
      openSnackbar({
        type: 'success',
        text: t('admin.notifications.channels.success') || 'Cập nhật kênh thông báo thành công',
      });
    } catch (err: unknown) {
      if (channelsQuery.data?.data) {
        setChannelConfigState(channelsQuery.data.data);
      }
      openSnackbar({
        type: 'error',
        text: getErrorMessage(err, t('admin.notifications.channels.error') || 'Lưu cấu hình kênh thất bại'),
      });
    }
  };

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t('admin.notifications.header')} showBackIcon onBackClick={() => navigate('/admin')} />
      <IconGradients />

      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 pt-6">
        {/* Banner */}
        <Card className="overflow-hidden bg-clay-primary/10">
          <div className="flex items-center gap-4">
            <div className="rounded-clay bg-clay-primary p-3 text-clay-on-primary shadow-clay-raised">
              <NotificationIcon size={28} />
            </div>
            <div>
              <h1 className="clay-title-h2 text-clay-text">{t('admin.notifications.title')}</h1>
              <p className="text-sm text-clay-text-muted">{t('admin.notifications.subtitle')}</p>
            </div>
          </div>
        </Card>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-clay-highlight/40 pb-2">
          {[
            { key: 'overview', label: t('admin.notifications.tabs.overview') },
            { key: 'deliveries', label: t('admin.notifications.tabs.deliveries') },
            { key: 'templates', label: t('admin.notifications.tabs.templates') },
            { key: 'channels', label: t('admin.notifications.tabs.channels') },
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

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <section className="space-y-6">
            {overviewQuery.isLoading ? (
              <AdminSkeleton rows={3} />
            ) : !overview ? (
              <Card className="text-center py-8 text-clay-expense">{t('admin.notifications.overview.error')}</Card>
            ) : (
              <>
                {/* Metric KPIs */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Card className="p-4 text-center">
                    <p className="font-baloo text-3xl font-bold text-clay-primary">
                      {formatNumber(overview.totalNotifications || 0)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-clay-text-muted">{t('admin.notifications.overview.total')}</p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="font-baloo text-3xl font-bold text-clay-income">
                      {formatNumber(overview.totalSent || 0)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-clay-text-muted">{t('admin.notifications.overview.sent')}</p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="font-baloo text-3xl font-bold text-clay-warning">
                      {formatNumber(overview.totalPending || 0)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-clay-text-muted">{t('admin.notifications.overview.pending')}</p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="font-baloo text-3xl font-bold text-clay-expense">
                      {formatNumber(overview.totalFailed || 0)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-clay-text-muted">{t('admin.notifications.overview.failed')}</p>
                  </Card>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Delivery Success Rate Card */}
                  <Card className="space-y-3 p-5">
                    <h3 className="clay-title-h3 text-clay-text">{t('admin.notifications.overview.performance')}</h3>
                    <div className="flex items-baseline gap-2">
                      <span className="font-baloo text-4xl font-bold text-clay-income">
                        {overview.deliverySuccessRate || 0}%
                      </span>
                      <span className="text-xs text-clay-text-muted">{t('admin.notifications.overview.successRate')}</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-clay-border shadow-inner">
                      <div
                        className="h-full bg-clay-income transition-all"
                        style={{ width: `${Math.min(100, overview.deliverySuccessRate || 0)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-clay-text-muted pt-1">
                      <span>{t('admin.notifications.overview.read', { count: formatNumber(overview.totalRead || 0) })}</span>
                      <span>{t('admin.notifications.overview.unread', { count: formatNumber(overview.totalUnread || 0) })}</span>
                    </div>
                  </Card>

                  {/* Channel Breakdown */}
                  <Card className="space-y-3 p-5">
                    <h3 className="clay-title-h3 text-clay-text">{t('admin.notifications.overview.channelBreakdown')}</h3>
                    <div className="space-y-2.5">
                      {(overview.channelBreakdown || []).map((ch) => (
                        <div key={ch.channel} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-clay-text">{ch.channel}</span>
                            <span className="text-clay-text-muted">
                              {t('admin.notifications.overview.channelItem', { sent: ch.sent, failed: ch.failed })}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-clay-border shadow-inner">
                            <div
                              className="h-full bg-clay-primary"
                              style={{
                                width: `${ch.total > 0 ? (ch.sent / ch.total) * 100 : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 2: DELIVERIES */}
        {activeTab === 'deliveries' && (
          <section className="space-y-4">
            {/* Filter Bar */}
            <Card className="flex flex-wrap items-center gap-3 p-4">
              <input
                type="text"
                value={searchDelivery}
                onChange={(e) => setSearchDelivery(e.target.value)}
                placeholder={t('admin.notifications.deliveries.searchPlaceholder')}
                className="w-full sm:w-64 rounded-clay border border-clay-border bg-clay-surface px-3 py-1.5 text-xs text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
              />

              <select
                value={filterChannel}
                onChange={(e) => setFilterChannel(e.target.value as any)}
                className="rounded-clay border border-clay-border bg-clay-surface px-3 py-1.5 text-xs text-clay-text focus:outline-none"
              >
                <option value="">{t('admin.notifications.deliveries.allChannels')}</option>
                <option value="IN_APP">IN_APP</option>
                <option value="EMAIL">EMAIL</option>
                <option value="PUSH">PUSH</option>
                <option value="ZALO">ZALO</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="rounded-clay border border-clay-border bg-clay-surface px-3 py-1.5 text-xs text-clay-text focus:outline-none"
              >
                <option value="">{t('admin.notifications.deliveries.allStatuses')}</option>
                <option value="PENDING">PENDING</option>
                <option value="SENT">SENT</option>
                <option value="FAILED">FAILED</option>
                <option value="SKIPPED">SKIPPED</option>
              </select>

              <Button
                variant="ghost"
                className="px-2.5 py-1.5 text-xs"
                onClick={() => deliveriesQuery.refetch()}
                disabled={deliveriesQuery.isFetching}
              >
                <RefreshIcon size={16} />
              </Button>
            </Card>

            {/* Deliveries List */}
            {deliveriesQuery.isLoading ? (
              <AdminSkeleton rows={5} />
            ) : deliveries.length === 0 ? (
              <Card className="text-center py-8 text-clay-text-muted">
                {t('admin.notifications.deliveries.empty')}
              </Card>
            ) : (
              <div className="grid gap-3">
                {deliveries.map((item) => (
                  <Card key={item.id} className="p-4 space-y-2 border border-clay-highlight/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-clay-primary/10 px-2 py-0.5 text-xs font-bold text-clay-primary">
                          {item.channel}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-bold ${
                            item.status === 'SENT'
                              ? 'bg-clay-income/20 text-clay-income'
                              : item.status === 'FAILED'
                                ? 'bg-clay-expense/20 text-clay-expense'
                                : 'bg-clay-warning/20 text-clay-warning'
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="text-xs font-semibold text-clay-text">
                          {item.user?.fullName || item.user?.email || t('admin.notifications.deliveries.anonymousUser')}
                        </span>
                      </div>

                      <span className="text-[11px] text-clay-text-muted">
                        {item.createdAt ? formatDate(item.createdAt, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ''}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-clay-text">{item.notification?.title}</p>
                      <p className="text-xs text-clay-text-muted line-clamp-2">{item.notification?.message}</p>
                    </div>

                    {item.failureReason && (
                      <div className="rounded bg-clay-expense/10 p-2 text-xs text-clay-expense">
                        <strong>{t('admin.notifications.deliveries.errorLabel')}</strong> {item.failureReason} ({t('admin.notifications.deliveries.attempts', { count: item.attemptCount })})
                      </div>
                    )}

                    {canRetry && item.status === 'FAILED' && (
                      <div className="flex justify-end pt-1">
                        <Button
                          variant="secondary"
                          className="px-3 py-1 text-xs"
                          onClick={() => handleRetry(item.id)}
                          disabled={retryMutation.isPending}
                        >
                          <RefreshIcon size={14} /> {retryMutation.isPending ? t('admin.notifications.deliveries.retrying') : t('admin.notifications.deliveries.retry')}
                        </Button>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: TEMPLATES */}
        {activeTab === 'templates' && (
          <section className="space-y-4">
            {templatesQuery.isLoading ? (
              <AdminSkeleton rows={4} />
            ) : templates.length === 0 ? (
              <Card className="text-center py-8 text-clay-text-muted">
                {t('admin.notifications.templates.empty')}
              </Card>
            ) : (
              <div className="grid gap-3">
                {templates.map((tmpl) => {
                  const tmplVars = extractTemplateVariables(tmpl);
                  return (
                    <Card key={tmpl.id} className="p-4 space-y-2 border border-clay-highlight/40">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-clay-primary/10 px-2 py-0.5 text-xs font-bold text-clay-primary">
                            {tmpl.type}
                          </span>
                          <span className="rounded bg-clay-surface px-2 py-0.5 text-xs font-semibold text-clay-text border border-clay-border">
                            {tmpl.channel}
                          </span>
                          <span className="rounded bg-clay-info/10 px-2 py-0.5 text-xs font-bold text-clay-info uppercase">
                            {tmpl.language}
                          </span>
                        </div>

                        {canUpdateTemplate && (
                          <Button
                            variant="ghost"
                            className="px-2.5 py-1 text-xs"
                            onClick={() => handleOpenEditTemplate(tmpl)}
                          >
                            <EditIcon size={14} /> {t('admin.notifications.templates.edit')}
                          </Button>
                        )}
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-bold text-clay-text">{tmpl.titleTemplate}</p>
                        <p className="text-xs text-clay-text-muted whitespace-pre-line">{tmpl.bodyTemplate}</p>
                      </div>

                      {tmplVars.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-1">
                          <span className="text-[11px] text-clay-text-muted">{t('admin.notifications.templates.variables')}</span>
                          {tmplVars.map((v) => (
                            <span key={v} className="rounded bg-clay-bg px-1.5 py-0.5 font-mono text-[10px] text-clay-primary shadow-inner">
                              {`{{${v}}}`}
                            </span>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 4: CHANNELS */}
        {activeTab === 'channels' && (
          <section className="space-y-4">
            <Card className="space-y-5 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="clay-title-h3 text-clay-text">{t('admin.notifications.channels.title')}</h3>
                  <p className="text-xs text-clay-text-muted mt-1">
                    {t('admin.notifications.channels.subtitle')}
                  </p>
                </div>
                {updateChannelsMutation.isPending && (
                  <span className="text-xs font-semibold text-clay-primary animate-pulse">
                    {t('admin.notifications.channels.syncing')}
                  </span>
                )}
              </div>

              <div className="space-y-4 divide-y divide-clay-highlight/30">
                <div className="flex items-center justify-between pt-3">
                  <div>
                    <p className="text-sm font-bold text-clay-text">{t('admin.notifications.channels.inAppTitle')}</p>
                    <p className="text-xs text-clay-text-muted">{t('admin.notifications.channels.inAppDesc')}</p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      disabled={!canUpdateConfig || updateChannelsMutation.isPending}
                      className="peer sr-only"
                      checked={channelConfigState.inAppEnabled}
                      onChange={(e) => handleToggleChannel('inAppEnabled', e.target.checked)}
                    />
                    <div className="peer h-6 w-11 rounded-full bg-clay-border after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-clay-primary peer-checked:after:translate-x-full shadow-inner" />
                  </label>
                </div>

                <div className="flex items-center justify-between pt-3">
                  <div>
                    <p className="text-sm font-bold text-clay-text">{t('admin.notifications.channels.emailTitle')}</p>
                    <p className="text-xs text-clay-text-muted">{t('admin.notifications.channels.emailDesc')}</p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      disabled={!canUpdateConfig || updateChannelsMutation.isPending}
                      className="peer sr-only"
                      checked={channelConfigState.emailEnabled}
                      onChange={(e) => handleToggleChannel('emailEnabled', e.target.checked)}
                    />
                    <div className="peer h-6 w-11 rounded-full bg-clay-border after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-clay-primary peer-checked:after:translate-x-full shadow-inner" />
                  </label>
                </div>

                <div className="flex items-center justify-between pt-3">
                  <div>
                    <p className="text-sm font-bold text-clay-text">{t('admin.notifications.channels.zaloTitle')}</p>
                    <p className="text-xs text-clay-text-muted">{t('admin.notifications.channels.zaloDesc')}</p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      disabled={!canUpdateConfig || updateChannelsMutation.isPending}
                      className="peer sr-only"
                      checked={channelConfigState.zaloEnabled}
                      onChange={(e) => handleToggleChannel('zaloEnabled', e.target.checked)}
                    />
                    <div className="peer h-6 w-11 rounded-full bg-clay-border after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-clay-primary peer-checked:after:translate-x-full shadow-inner" />
                  </label>
                </div>

                <div className="flex items-center justify-between pt-3">
                  <div>
                    <p className="text-sm font-bold text-clay-text">{t('admin.notifications.channels.pushTitle')}</p>
                    <p className="text-xs text-clay-text-muted">{t('admin.notifications.channels.pushDesc')}</p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      disabled={!canUpdateConfig || updateChannelsMutation.isPending}
                      className="peer sr-only"
                      checked={channelConfigState.pushEnabled}
                      onChange={(e) => handleToggleChannel('pushEnabled', e.target.checked)}
                    />
                    <div className="peer h-6 w-11 rounded-full bg-clay-border after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-clay-primary peer-checked:after:translate-x-full shadow-inner" />
                  </label>
                </div>
              </div>
            </Card>
          </section>
        )}

      </main>

      {/* Edit Template Modal */}
      {selectedTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg space-y-4 bg-clay-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-clay-highlight/40 pb-3">
              <div>
                <h3 className="clay-title-h3 text-clay-text">{t('admin.notifications.templates.modalTitle')}</h3>
                <p className="font-mono text-xs text-clay-primary mt-0.5">
                  {selectedTemplate.type} ({selectedTemplate.language})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTemplate(null)}
                className="text-clay-text-muted hover:text-clay-text"
              >
                <CloseIcon size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-clay-text mb-1">
                  {t('admin.notifications.templates.titleLabel')}
                </label>
                <input
                  type="text"
                  className="w-full rounded-clay border border-clay-border bg-clay-surface p-2 text-sm text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
                  value={editTitleTemplate}
                  onChange={(e) => setEditTitleTemplate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-clay-text mb-1">
                  {t('admin.notifications.templates.bodyLabel')}
                </label>
                <textarea
                  className="w-full rounded-clay border border-clay-border bg-clay-surface p-2 text-xs text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
                  rows={4}
                  value={editBodyTemplate}
                  onChange={(e) => setEditBodyTemplate(e.target.value)}
                />
              </div>

              {extractTemplateVariables(selectedTemplate).length > 0 && (
                <div className="rounded bg-clay-bg p-2 text-[11px] text-clay-text-muted">
                  <strong>{t('admin.notifications.templates.availableVars')}</strong> {extractTemplateVariables(selectedTemplate).map((v) => `{{${v}}}`).join(', ')}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-clay-highlight/40">
              <Button variant="ghost" onClick={() => setSelectedTemplate(null)}>
                {t('admin.notifications.templates.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={handleSaveTemplate}
                disabled={updateTemplateMutation.isPending}
              >
                {updateTemplateMutation.isPending ? t('admin.notifications.templates.saving') : t('admin.notifications.templates.save')}
              </Button>
            </div>

          </Card>
        </div>
      )}
    </Page>
  );
};

export default AdminNotificationsPage;

