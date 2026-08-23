import { apiClient } from '@/lib/api-client';
import { ApiResponse } from '@/types/auth';

export type AiFeatureKey = 'assistant' | 'forecasting' | 'anomalies' | 'query';
export type AiFeatureStatus = 'ENABLED' | 'DISABLED' | 'DEGRADED';
export type AiRequestStatus = 'SUCCESS' | 'FAILED' | 'RATE_LIMITED';

export interface AiFeatureStatusItem {
  key: AiFeatureKey;
  name: string;
  enabled: boolean;
  status: AiFeatureStatus;
  settingKey: string;
  provider: string;
  model: string;
  description: string;
}

export interface AiUsageSummary {
  period: 'today' | 'week' | 'month';
  totalRequests: number;
  successRequests: number;
  failedRequests: number;
  rateLimitEvents: number;
  successRate: number;
  avgLatencyMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  isUsageAvailable: boolean;
  byFeature: Array<{
    feature: string;
    total: number;
    success: number;
    failed: number;
    avgLatencyMs: number;
    totalTokens: number;
  }>;
}

export interface AiRequestLogItem {
  id: string;
  userId: string | null;
  feature: string;
  provider: string;
  model: string;
  status: AiRequestStatus;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  latencyMs: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface AiRequestLogQueryParams {
  feature?: string;
  status?: AiRequestStatus;
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface AiRateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export const adminAiService = {
  async getFeatureStatuses(): Promise<ApiResponse<AiFeatureStatusItem[]>> {
    const response = await apiClient.get('/admin/ai/status');
    return response.data;
  },

  async toggleFeature(featureKey: string, enabled: boolean): Promise<ApiResponse<AiFeatureStatusItem>> {
    const response = await apiClient.post(`/admin/ai/features/${featureKey}/toggle`, { enabled });
    return response.data;
  },

  async getUsageSummary(params?: { period?: 'today' | 'week' | 'month' }): Promise<ApiResponse<AiUsageSummary>> {
    const response = await apiClient.get('/admin/ai/usage', { params });
    return response.data;
  },

  async getLogs(
    params?: AiRequestLogQueryParams,
  ): Promise<ApiResponse<AiRequestLogItem[]> & { meta: { total: number; page: number; limit: number; totalPages: number } }> {
    const response = await apiClient.get('/admin/ai/logs', { params });
    return response.data;
  },

  async getRateLimitConfig(): Promise<ApiResponse<AiRateLimitConfig>> {
    const response = await apiClient.get('/admin/ai/rate-limit');
    return response.data;
  },

  async updateRateLimitConfig(data: AiRateLimitConfig): Promise<ApiResponse<AiRateLimitConfig>> {
    const response = await apiClient.put('/admin/ai/rate-limit', data);
    return response.data;
  },
};
