import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationService } from "@/services/integration.service";
import { CreateApiKeyInput, CreateWebhookInput, UpdateWebhookInput } from "@/types/integration";

export const integrationKeys = {
  all: ["integrations"] as const,
  apiKeys: ["integrations", "api-keys"] as const,
  webhooks: ["integrations", "webhooks"] as const,
  deliveries: (endpointId: string) => ["integrations", "webhooks", endpointId, "deliveries"] as const,
};

export function useApiKeys(enabled: boolean) {
  return useQuery({
    queryKey: integrationKeys.apiKeys,
    queryFn: integrationService.listApiKeys,
    enabled,
    staleTime: 30_000,
  });
}

export function useCreateApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateApiKeyInput) => integrationService.createApiKey(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: integrationKeys.apiKeys }),
    // Raw keys must leave the mutation cache as soon as the one-time modal owns the value.
    gcTime: 0,
  });
}

export function useRevokeApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => integrationService.revokeApiKey(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: integrationKeys.apiKeys }),
  });
}

export function useWebhooks(enabled: boolean) {
  return useQuery({
    queryKey: integrationKeys.webhooks,
    queryFn: integrationService.listWebhooks,
    enabled,
    staleTime: 30_000,
  });
}

export function useCreateWebhook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWebhookInput) => integrationService.createWebhook(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: integrationKeys.webhooks }),
    // Signing secrets are one-time values and must not remain in the mutation cache.
    gcTime: 0,
  });
}

export function useUpdateWebhook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateWebhookInput }) => integrationService.updateWebhook(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: integrationKeys.webhooks }),
  });
}

export function useDeleteWebhook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => integrationService.deleteWebhook(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: integrationKeys.webhooks }),
  });
}

export function useWebhookDeliveries(endpointId: string | null) {
  return useQuery({
    queryKey: integrationKeys.deliveries(endpointId || "none"),
    queryFn: () => {
      if (!endpointId) throw new Error("Webhook endpoint ID is required");
      return integrationService.listDeliveries(endpointId);
    },
    enabled: Boolean(endpointId),
    refetchInterval: endpointId ? 10_000 : false,
  });
}

export function useTestWebhook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (endpointId: string) => integrationService.testWebhook(endpointId),
    onSuccess: (_, endpointId) => queryClient.invalidateQueries({ queryKey: integrationKeys.deliveries(endpointId) }),
  });
}

export function useRetryWebhookDelivery() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ endpointId, deliveryId }: { endpointId: string; deliveryId: string }) =>
      integrationService.retryDelivery(endpointId, deliveryId),
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({ queryKey: integrationKeys.deliveries(variables.endpointId) }),
  });
}
