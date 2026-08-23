import React, { useState } from 'react';
import { Header, Page, useNavigate } from 'zmp-ui';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { LocalizedDateInput } from '@/components/shared/LocalizedDateInput';
import {
  AlertTriangleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  EditIcon,
  IconGradients,
  LockIcon,
  RefreshIcon,
  ServerIcon,
  SettingsIcon,
  ShieldIcon,
} from '@/components/ui/icons';
import { PERMISSIONS } from '@/common/constants';
import { usePermission } from '@/hooks/use-permission';
import {
  useAdminSettings,
  useUpdateMaintenanceMode,
  useUpdateSetting,
} from '@/hooks/use-admin-settings';
import { SettingCategory, SystemSettingItem } from '@/services/admin-settings.service';
import { useI18n } from '@/i18n';
import { AdminSkeleton } from '@/pages/admin/components/AdminSkeleton';

function toDatetimeLocalValue(isoOrDateString?: string | null): string {
  if (!isoOrDateString) return '';
  const date = new Date(isoOrDateString);
  if (isNaN(date.getTime())) return '';
  const pad = (n: number) => n.toString().padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function toIsoValue(datetimeLocalString?: string | null): string | null {
  if (!datetimeLocalString || !datetimeLocalString.trim()) return null;
  const date = new Date(datetimeLocalString);
  if (isNaN(date.getTime())) return null;
  return date.toISOString();
}

const CATEGORIES: Array<{ key: SettingCategory | 'ALL'; labelKey: string }> = [
  { key: 'ALL', labelKey: 'admin.settings.categories.ALL' },
  { key: 'GENERAL', labelKey: 'admin.settings.categories.GENERAL' },
  { key: 'SECURITY', labelKey: 'admin.settings.categories.SECURITY' },
  { key: 'NOTIFICATION', labelKey: 'admin.settings.categories.NOTIFICATION' },
  { key: 'AI', labelKey: 'admin.settings.categories.AI' },
  { key: 'SYSTEM', labelKey: 'admin.settings.categories.SYSTEM' },
];

export const AdminSettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { hasPermission } = usePermission();
  const canUpdateConfig = hasPermission(PERMISSIONS.SYSTEM_CONFIG_UPDATE);
  const canUpdateMaintenance = hasPermission(PERMISSIONS.MAINTENANCE_MODE_UPDATE);

  const [activeCategory, setActiveCategory] = useState<SettingCategory | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSetting, setSelectedSetting] = useState<SystemSettingItem | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // Maintenance state (stores datetime-local string 'YYYY-MM-DDTHH:mm')
  const [maintEnabled, setMaintEnabled] = useState<boolean | null>(null);
  const [maintMessage, setMaintMessage] = useState<string>('');
  const [maintStartAt, setMaintStartAt] = useState<string>('');
  const [maintEndAt, setMaintEndAt] = useState<string>('');
  const [maintenanceDirty, setMaintenanceDirty] = useState(false);

  const settingsQuery = useAdminSettings(
    activeCategory === 'ALL' ? undefined : { category: activeCategory },
  );
  const updateSettingMutation = useUpdateSetting();
  const updateMaintenanceMutation = useUpdateMaintenanceMode();

  const settings = settingsQuery.data?.data ?? [];

  // Initialize maintenance fields once loaded
  React.useEffect(() => {
    if (settings.length > 0 && maintEnabled === null) {
      const enabledSetting = settings.find((s) => s.key === 'system.maintenance.enabled');
      const msgSetting = settings.find((s) => s.key === 'system.maintenance.message');
      const startSetting = settings.find((s) => s.key === 'system.maintenance.start_at');
      const endSetting = settings.find((s) => s.key === 'system.maintenance.end_at');

      setMaintEnabled(enabledSetting ? enabledSetting.value === 'true' : false);
      setMaintMessage(msgSetting?.value || 'Hệ thống FinWise đang bảo trì để nâng cấp định kỳ.');
      setMaintStartAt(toDatetimeLocalValue(startSetting?.value));
      setMaintEndAt(toDatetimeLocalValue(endSetting?.value));
    }
  }, [settings, maintEnabled]);

  const filteredSettings = settings.filter((s) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return s.key.toLowerCase().includes(term) || (s.description && s.description.toLowerCase().includes(term));
  });

  const handleOpenEdit = (setting: SystemSettingItem) => {
    setSelectedSetting(setting);
    setEditValue(setting.value);
    setEditError(null);
  };

  const handleSaveSetting = async () => {
    if (!selectedSetting) return;

    // Type validation
    if (selectedSetting.type === 'NUMBER') {
      const num = Number(editValue);
      if (isNaN(num)) {
        setEditError(t('admin.settings.modal.numberError') || 'Giá trị phải là một số hợp lệ');
        return;
      }
    } else if (selectedSetting.type === 'BOOLEAN') {
      if (editValue !== 'true' && editValue !== 'false') {
        setEditError(t('admin.settings.modal.booleanError') || 'Giá trị phải là true hoặc false');
        return;
      }
    } else if (selectedSetting.type === 'JSON') {
      try {
        JSON.parse(editValue);
      } catch {
        setEditError(t('admin.settings.modal.jsonError') || 'Chuỗi JSON không hợp lệ');
        return;
      }
    }

    try {
      await updateSettingMutation.mutateAsync({
        key: selectedSetting.key,
        data: {
          value:
            selectedSetting.type === 'BOOLEAN'
              ? editValue === 'true'
              : selectedSetting.type === 'NUMBER'
                ? Number(editValue)
                : selectedSetting.type === 'JSON'
                  ? JSON.parse(editValue)
                  : editValue,
        },
      });
      setSelectedSetting(null);
    } catch (err: any) {
      setEditError(err?.response?.data?.message || t('admin.settings.modal.error') || 'Cập nhật cấu hình thất bại');
    }
  };

  const handleSaveMaintenance = async () => {
    try {
      await updateMaintenanceMutation.mutateAsync({
        enabled: !!maintEnabled,
        message: maintMessage,
        startAt: toIsoValue(maintStartAt),
        endAt: toIsoValue(maintEndAt),
      });
      setMaintenanceDirty(false);
      alert(t('admin.settings.maintenance.success') || 'Đã cập nhật cấu hình bảo trì hệ thống thành công');
    } catch (err: any) {
      alert(err?.response?.data?.message || t('admin.settings.maintenance.error') || 'Cập nhật chế độ bảo trì thất bại');
    }
  };

  const setPresetDuration = (minutes: number) => {
    const now = new Date();
    const end = new Date(now.getTime() + minutes * 60 * 1000);
    setMaintStartAt(toDatetimeLocalValue(now.toISOString()));
    setMaintEndAt(toDatetimeLocalValue(end.toISOString()));
    setMaintenanceDirty(true);
  };

  const clearSchedule = () => {
    setMaintStartAt('');
    setMaintEndAt('');
    setMaintenanceDirty(true);
  };

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t('admin.settings.header')} showBackIcon onBackClick={() => navigate('/admin')} />
      <IconGradients />

      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 pt-6">
        {/* Banner */}
        <Card className="overflow-hidden bg-clay-primary/10">
          <div className="flex items-center gap-4">
            <div className="rounded-clay bg-clay-primary p-3 text-clay-on-primary shadow-clay-raised">
              <SettingsIcon size={28} />
            </div>
            <div>
              <h1 className="clay-title-h2 text-clay-text">{t('admin.settings.title')}</h1>
              <p className="text-sm text-clay-text-muted">{t('admin.settings.subtitle')}</p>
            </div>
          </div>
        </Card>

        {/* Global Maintenance Mode Section */}
        <section aria-labelledby="maintenance-heading">
          <Card className={`border-2 transition-colors ${maintEnabled ? 'border-clay-warning/70 bg-clay-warning/10' : 'border-clay-highlight/40'}`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className={`rounded-full p-2.5 ${maintEnabled ? 'bg-clay-warning text-clay-on-primary animate-pulse' : 'bg-clay-surface text-clay-text-muted'} shadow-clay-raised`}>
                  <AlertTriangleIcon size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 id="maintenance-heading" className="clay-title-h3 text-clay-text">{t('admin.settings.maintenance.title')}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${maintEnabled ? 'bg-clay-warning text-white' : 'bg-clay-income/20 text-clay-income'}`}>
                      {maintEnabled ? t('admin.settings.maintenance.active') : t('admin.settings.maintenance.normal')}
                    </span>
                  </div>
                  <p className="text-xs text-clay-text-muted mt-0.5">
                    {t('admin.settings.maintenance.description')}
                  </p>
                </div>
              </div>

              {canUpdateMaintenance && (
                <div className="flex items-center gap-3">
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={!!maintEnabled}
                      onChange={(e) => {
                        setMaintEnabled(e.target.checked);
                        setMaintenanceDirty(true);
                      }}
                    />
                    <div className="peer h-7 w-12 rounded-full bg-clay-border after:absolute after:left-[4px] after:top-[4px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-clay-warning peer-checked:after:translate-x-full peer-checked:after:border-white shadow-inner" />
                  </label>
                </div>
              )}
            </div>

            {/* Maintenance Parameters */}
            <div className="mt-4 space-y-4 pt-3 border-t border-clay-highlight/30">
              <div>
                <label className="block text-xs font-semibold text-clay-text-muted mb-1">
                  {t('admin.settings.maintenance.messageLabel')}
                </label>
                <textarea
                  className="w-full rounded-clay border border-clay-border bg-clay-surface p-2.5 text-sm text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
                  rows={2}
                  disabled={!canUpdateMaintenance}
                  value={maintMessage}
                  onChange={(e) => {
                    setMaintMessage(e.target.value);
                    setMaintenanceDirty(true);
                  }}
                  placeholder={t('admin.settings.maintenance.messagePlaceholder')}
                />
              </div>

              {/* Date Time Picker Fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-clay-text-muted mb-1">
                    {t('admin.settings.maintenance.startAtLabel')}
                  </label>
                  <LocalizedDateInput
                    type="datetime-local"
                    disabled={!canUpdateMaintenance}
                    value={maintStartAt}
                    onChange={(e) => {
                      setMaintStartAt(e.target.value);
                      setMaintenanceDirty(true);
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-clay-text-muted mb-1">
                    {t('admin.settings.maintenance.endAtLabel')}
                  </label>
                  <LocalizedDateInput
                    type="datetime-local"
                    disabled={!canUpdateMaintenance}
                    value={maintEndAt}
                    onChange={(e) => {
                      setMaintEndAt(e.target.value);
                      setMaintenanceDirty(true);
                    }}
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              {canUpdateMaintenance && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-clay-text-muted">{t('admin.settings.maintenance.quickSelect')}</span>
                  {[
                    { label: t('admin.settings.maintenance.minutes', { count: 30 }), mins: 30 },
                    { label: t('admin.settings.maintenance.hours', { count: 1 }), mins: 60 },
                    { label: t('admin.settings.maintenance.hours', { count: 2 }), mins: 120 },
                    { label: t('admin.settings.maintenance.hours', { count: 4 }), mins: 240 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setPresetDuration(preset.mins)}
                      className="rounded-full bg-clay-surface px-2.5 py-1 text-[11px] font-semibold text-clay-text border border-clay-highlight/40 hover:bg-clay-primary/10 hover:text-clay-primary transition-all shadow-clay-sm"
                    >
                      +{preset.label}
                    </button>
                  ))}
                  {(maintStartAt || maintEndAt) && (
                    <button
                      type="button"
                      onClick={clearSchedule}
                      className="rounded-full bg-clay-expense/10 px-2.5 py-1 text-[11px] font-semibold text-clay-expense border border-clay-expense/20 hover:bg-clay-expense/20 transition-all"
                    >
                      {t('admin.settings.maintenance.clearSchedule')}
                    </button>
                  )}
                </div>
              )}

              {canUpdateMaintenance && maintenanceDirty && (
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-clay-highlight/20">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const enabledSetting = settings.find((s) => s.key === 'system.maintenance.enabled');
                      const msgSetting = settings.find((s) => s.key === 'system.maintenance.message');
                      const startSetting = settings.find((s) => s.key === 'system.maintenance.start_at');
                      const endSetting = settings.find((s) => s.key === 'system.maintenance.end_at');

                      setMaintEnabled(enabledSetting ? enabledSetting.value === 'true' : false);
                      setMaintMessage(msgSetting?.value || 'Hệ thống FinWise đang bảo trì để nâng cấp định kỳ.');
                      setMaintStartAt(toDatetimeLocalValue(startSetting?.value));
                      setMaintEndAt(toDatetimeLocalValue(endSetting?.value));
                      setMaintenanceDirty(false);
                    }}
                    className="px-4 py-2 text-sm text-clay-text-muted hover:text-clay-text"
                  >
                    {t('admin.settings.maintenance.cancel')}
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleSaveMaintenance}
                    disabled={updateMaintenanceMutation.isPending}
                    className="gap-2 px-5 py-2 text-sm"
                  >
                    {updateMaintenanceMutation.isPending ? t('admin.settings.maintenance.saving') : t('admin.settings.maintenance.save')}
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </section>

        {/* Dynamic System Settings Section */}
        <section aria-labelledby="settings-list-heading" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="settings-list-heading" className="clay-title-h3 text-clay-text">
              {t('admin.settings.list.title')} ({filteredSettings.length})
            </h2>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('admin.settings.list.searchPlaceholder')}
                className="w-full sm:w-64 rounded-clay border border-clay-border bg-clay-surface px-3 py-1.5 text-xs text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
              />
              <Button
                variant="ghost"
                className="px-2.5 py-1.5 text-xs"
                onClick={() => settingsQuery.refetch()}
                disabled={settingsQuery.isFetching}
              >
                <RefreshIcon size={16} />
              </Button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  activeCategory === cat.key
                    ? 'bg-clay-primary text-clay-on-primary shadow-clay-raised'
                    : 'bg-clay-surface text-clay-text-muted border border-clay-highlight/40 hover:text-clay-text'
                }`}
              >
                {t(cat.labelKey)}
              </button>
            ))}
          </div>

          {/* Settings Grid */}
          {settingsQuery.isLoading ? (
            <AdminSkeleton rows={4} />
          ) : filteredSettings.length === 0 ? (
            <Card className="text-center py-8 text-clay-text-muted">
              {t('admin.settings.list.empty')}
            </Card>
          ) : (
            <div className="grid gap-3">
              {filteredSettings.map((setting) => (
                <Card
                  key={setting.key}
                  className="flex flex-col justify-between gap-3 border border-clay-highlight/40 p-4 transition-all sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-clay-text">{setting.key}</span>
                      <span className="rounded bg-clay-primary/10 px-2 py-0.5 text-[11px] font-bold text-clay-primary">
                        {setting.category}
                      </span>
                      <span className="rounded bg-clay-surface px-2 py-0.5 text-[11px] font-semibold text-clay-text-muted border border-clay-border">
                        {setting.type}
                      </span>
                      {setting.isPublic && (
                        <span className="rounded bg-clay-info/10 px-2 py-0.5 text-[11px] font-semibold text-clay-info">
                          {t('admin.settings.list.public')}
                        </span>
                      )}
                      {!setting.isEditable && (
                        <span className="flex items-center gap-1 rounded bg-clay-expense/10 px-2 py-0.5 text-[11px] font-bold text-clay-expense">
                          <LockIcon size={11} /> {t('admin.settings.list.immutable')}
                        </span>
                      )}
                    </div>
                    {setting.description && (
                      <p className="text-xs text-clay-text-muted">{setting.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="max-w-[220px] truncate rounded bg-clay-bg px-3 py-1 font-mono text-xs font-semibold text-clay-text shadow-inner">
                      {setting.value}
                    </div>

                    {canUpdateConfig && setting.isEditable && (
                      <Button
                        variant="secondary"
                        className="px-2.5 py-1 text-xs"
                        onClick={() => handleOpenEdit(setting)}
                      >
                        <EditIcon size={14} /> {t('admin.settings.list.edit')}
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Edit Setting Modal */}
      {selectedSetting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg space-y-4 bg-clay-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-clay-highlight/40 pb-3">
              <div>
                <h3 className="clay-title-h3 text-clay-text">{t('admin.settings.modal.title')}</h3>
                <p className="font-mono text-xs text-clay-primary mt-0.5">{selectedSetting.key}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSetting(null)}
                className="text-clay-text-muted hover:text-clay-text"
              >
                <CloseIcon size={20} />
              </button>
            </div>

            <div className="space-y-3">
              {selectedSetting.description && (
                <p className="text-xs text-clay-text-muted">{selectedSetting.description}</p>
              )}

              <div>
                <label className="block text-xs font-semibold text-clay-text mb-1">
                  {t('admin.settings.modal.valueLabel', { type: selectedSetting.type })}
                </label>
                {selectedSetting.type === 'BOOLEAN' ? (
                  <select
                    className="w-full rounded-clay border border-clay-border bg-clay-surface p-2.5 text-sm text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                  >
                    <option value="true">true</option>
                    <option value="false">false</option>
                  </select>
                ) : selectedSetting.type === 'JSON' ? (
                  <textarea
                    className="w-full font-mono rounded-clay border border-clay-border bg-clay-surface p-2.5 text-xs text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
                    rows={6}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                  />
                ) : (
                  <input
                    type={selectedSetting.type === 'NUMBER' ? 'number' : 'text'}
                    className="w-full rounded-clay border border-clay-border bg-clay-surface p-2.5 text-sm text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/50 shadow-inner"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                  />
                )}
              </div>

              {editError && (
                <p className="text-xs font-semibold text-clay-expense">{editError}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-clay-highlight/40">
              <Button variant="ghost" onClick={() => setSelectedSetting(null)}>
                {t('admin.settings.modal.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={handleSaveSetting}
                disabled={updateSettingMutation.isPending}
              >
                {updateSettingMutation.isPending ? t('admin.settings.modal.saving') : t('admin.settings.modal.save')}
              </Button>
            </div>

          </Card>
        </div>
      )}
    </Page>
  );
};

export default AdminSettingsPage;

