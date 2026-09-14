import { apiClient } from '@/lib/api-client';
import { ApiResponse } from '@/types/auth';

export type SettingType = 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON';
export type SettingCategory = 'GENERAL' | 'SECURITY' | 'NOTIFICATION' | 'AI' | 'SYSTEM';

export interface SystemSettingItem {
  key: string;
  value: string;
  type: SettingType;
  category: SettingCategory;
  description: string | null;
  isPublic: boolean;
  isEditable: boolean;
  createdAt: string;
  updatedAt: string;
  updatedBy: string | null;
}

export interface MaintenanceModeConfig {
  enabled: boolean;
  message?: string;
  startAt?: string | null;
  endAt?: string | null;
}

export interface PublicSystemConfig {
  maintenance: {
    enabled: boolean;
    message: string;
    startAt: string | null;
    endAt: string | null;
  };
  features: {
    aiAssistant: boolean;
    cashflowForecasting: boolean;
    anomalyDetection: boolean;
    queryEngine: boolean;
  };
  general: {
    defaultCurrency: string;
    defaultTimezone: string;
    maxUploadSizeMb: number;
  };
}

export const adminSettingsService = {
  async getSettings(params?: {
    category?: SettingCategory;
    isPublic?: boolean;
    search?: string;
  }): Promise<ApiResponse<SystemSettingItem[]>> {
    const response = await apiClient.get('/admin/settings', { params });
    return response.data;
  },

  async getSettingByKey(key: string): Promise<ApiResponse<SystemSettingItem>> {
    const response = await apiClient.get(`/admin/settings/${key}`);
    return response.data;
  },

  async updateSetting(key: string, data: { value: unknown; description?: string }): Promise<ApiResponse<SystemSettingItem>> {
    const response = await apiClient.patch(`/admin/settings/${key}`, data);
    return response.data;
  },

  async updateMaintenanceMode(data: MaintenanceModeConfig): Promise<ApiResponse<MaintenanceModeConfig>> {
    const response = await apiClient.post('/admin/settings/maintenance', data);
    return response.data;
  },

  async getPublicConfig(): Promise<ApiResponse<PublicSystemConfig>> {
    const response = await apiClient.get('/system/public-config');
    return response.data;
  },
};
