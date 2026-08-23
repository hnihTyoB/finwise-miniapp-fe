export type ApiKeyStatus = "ACTIVE" | "REVOKED" | "EXPIRED";
export type WebhookStatus = "ACTIVE" | "DISABLED";
export type WebhookDeliveryStatus = "PENDING" | "SUCCESS" | "FAILED";

export interface IntegrationApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: unknown[] | null;
}

export interface IntegrationActionResponse {
  success: boolean;
  data?: undefined;
  message?: string;
  errors?: unknown[] | null;
}

export interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  permissions: string[];
  ipWhitelist: string[];
  status: ApiKeyStatus;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApiKeyInput {
  name: string;
  permissions?: string[];
  ipWhitelist?: string[];
  expiresAt?: string | null;
}

export interface CreatedApiKey {
  apiKey: ApiKey;
  rawKey: string;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  description: string | null;
  events: string[];
  status: WebhookStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWebhookInput {
  url: string;
  description?: string;
  events: string[];
}

export interface UpdateWebhookInput {
  url?: string;
  description?: string;
  events?: string[];
  status?: WebhookStatus;
}

export interface CreatedWebhook {
  endpoint: WebhookEndpoint;
  secret: string;
}

export interface WebhookDelivery {
  id: string;
  eventId: string;
  event: string;
  status: WebhookDeliveryStatus;
  statusCode: number | null;
  responseBody: string | null;
  attemptCount: number;
  maxAttempts: number;
  lastAttemptAt: string | null;
  nextRetryAt: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface TestWebhookResult {
  deliveryId: string;
  message: string;
}
