import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminAiService,
  AiRateLimitConfig,
  AiRequestLogQueryParams,
} from '@/services/admin-ai.service';

export const ADMIN_AI_KEYS = {
  all: ['admin-ai'] as const,
  status: ['admin-ai', 'status'] as const,
  usage: (period?: string) => ['admin-ai', 'usage', period] as const,
  logs: (params?: AiRequestLogQueryParams) => ['admin-ai', 'logs', params] as const,
  rateLimit: ['admin-ai', 'rate-limit'] as const,
};

export function useAiFeatureStatuses() {
  return useQuery({
    queryKey: ADMIN_AI_KEYS.status,
    queryFn: () => adminAiService.getFeatureStatuses(),
  });
}

export function useAiUsageSummary(period: 'today' | 'week' | 'month' = 'today') {
  return useQuery({
    queryKey: ADMIN_AI_KEYS.usage(period),
    queryFn: () => adminAiService.getUsageSummary({ period }),
  });
}

export function useAiRequestLogs(params?: AiRequestLogQueryParams) {
  return useQuery({
    queryKey: ADMIN_AI_KEYS.logs(params),
    queryFn: () => adminAiService.getLogs(params),
  });
}

export function useAiRateLimitConfig() {
  return useQuery({
    queryKey: ADMIN_AI_KEYS.rateLimit,
    queryFn: () => adminAiService.getRateLimitConfig(),
  });
}

export function useToggleAiFeature() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ featureKey, enabled }: { featureKey: string; enabled: boolean }) =>
      adminAiService.toggleFeature(featureKey, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_AI_KEYS.status });
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['public-system-config'] });
    },
  });
}

export function useUpdateAiRateLimit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AiRateLimitConfig) => adminAiService.updateRateLimitConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_AI_KEYS.rateLimit });
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['public-system-config'] });
    },
  });
}

