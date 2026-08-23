import { apiClient } from "@/lib/api-client";
import {
  ApiKey,
  CreateApiKeyInput,
  CreatedApiKey,
  CreatedWebhook,
  CreateWebhookInput,
  IntegrationApiResponse,
  IntegrationActionResponse,
  TestWebhookResult,
  UpdateWebhookInput,
  WebhookDelivery,
  WebhookEndpoint,
} from "@/types/integration";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T, fallback: string): T {
  if (!response.success) throw new Error(response.message || fallback);
  return response;
}

export const integrationService = {
  async listApiKeys(): Promise<IntegrationApiResponse<ApiKey[]>> {
    const response = await apiClient.get<IntegrationApiResponse<ApiKey[]>>("/api-keys");
    return ensureSuccess(response.data, "Unable to load API keys");
  },

  async createApiKey(input: CreateApiKeyInput): Promise<IntegrationApiResponse<CreatedApiKey>> {
    const response = await apiClient.post<IntegrationApiResponse<CreatedApiKey>>("/api-keys", input);
    return ensureSuccess(response.data, "Unable to create API key");
  },

  async revokeApiKey(id: string): Promise<IntegrationActionResponse> {
    const response = await apiClient.delete<IntegrationActionResponse>(`/api-keys/${id}`);
    return ensureSuccess(response.data, "Unable to revoke API key");
  },

  async listWebhooks(): Promise<IntegrationApiResponse<WebhookEndpoint[]>> {
    const response = await apiClient.get<IntegrationApiResponse<WebhookEndpoint[]>>("/webhooks");
    return ensureSuccess(response.data, "Unable to load webhooks");
  },

  async createWebhook(input: CreateWebhookInput): Promise<IntegrationApiResponse<CreatedWebhook>> {
    const response = await apiClient.post<IntegrationApiResponse<CreatedWebhook>>("/webhooks", input);
    return ensureSuccess(response.data, "Unable to create webhook");
  },

  async updateWebhook(id: string, input: UpdateWebhookInput): Promise<IntegrationApiResponse<WebhookEndpoint>> {
    const response = await apiClient.put<IntegrationApiResponse<WebhookEndpoint>>(`/webhooks/${id}`, input);
    return ensureSuccess(response.data, "Unable to update webhook");
  },

  async deleteWebhook(id: string): Promise<IntegrationActionResponse> {
    const response = await apiClient.delete<IntegrationActionResponse>(`/webhooks/${id}`);
    return ensureSuccess(response.data, "Unable to delete webhook");
  },

  async listDeliveries(id: string): Promise<IntegrationApiResponse<WebhookDelivery[]>> {
    const response = await apiClient.get<IntegrationApiResponse<WebhookDelivery[]>>(`/webhooks/${id}/deliveries`);
    return ensureSuccess(response.data, "Unable to load webhook deliveries");
  },

  async testWebhook(id: string): Promise<IntegrationApiResponse<TestWebhookResult>> {
    const response = await apiClient.post<IntegrationApiResponse<TestWebhookResult>>(`/webhooks/${id}/test`);
    return ensureSuccess(response.data, "Unable to test webhook");
  },

  async retryDelivery(endpointId: string, deliveryId: string): Promise<IntegrationActionResponse> {
    const response = await apiClient.post<IntegrationActionResponse>(
      `/webhooks/${endpointId}/deliveries/${deliveryId}/retry`,
    );
    return ensureSuccess(response.data, "Unable to retry webhook delivery");
  },
};
