import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminSettingsService,
  MaintenanceModeConfig,
  SettingCategory,
} from '@/services/admin-settings.service';

export const ADMIN_SETTINGS_KEYS = {
  all: ['admin-settings'] as const,
  list: (params?: { category?: SettingCategory; isPublic?: boolean; search?: string }) =>
    ['admin-settings', 'list', params] as const,
  detail: (key: string) => ['admin-settings', 'detail', key] as const,
  publicConfig: ['public-system-config'] as const,
};


export function useAdminSettings(params?: {
  category?: SettingCategory;
  isPublic?: boolean;
  search?: string;
}) {
  return useQuery({
    queryKey: ADMIN_SETTINGS_KEYS.list(params),
    queryFn: () => adminSettingsService.getSettings(params),
  });
}

export function usePublicConfig() {
  return useQuery({
    queryKey: ADMIN_SETTINGS_KEYS.publicConfig,
    queryFn: () => adminSettingsService.getPublicConfig(),
    staleTime: 60 * 1000,
  });
}

export function useUpdateSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ key, data }: { key: string; data: { value: unknown; description?: string } }) =>
      adminSettingsService.updateSetting(key, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEYS.detail(variables.key) });
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEYS.publicConfig });
      if (variables.key.startsWith('notifications.')) {
        queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      }
      if (variables.key.startsWith('ai.')) {
        queryClient.invalidateQueries({ queryKey: ['admin-ai'] });
      }
    },
  });
}


export function useUpdateMaintenanceMode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: MaintenanceModeConfig) => adminSettingsService.updateMaintenanceMode(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_KEYS.publicConfig });
    },
  });
}
