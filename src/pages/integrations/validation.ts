import { z } from "zod";

const isPublicHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) return false;
    if (/^(10\.|127\.|169\.254\.|192\.168\.)/.test(host)) return false;
    const private172 = /^172\.(\d{1,3})\./.exec(host);
    if (private172 && Number(private172[1]) >= 16 && Number(private172[1]) <= 31) return false;
    return !/^\[?(?:f[cd][0-9a-f]{2}|fe80):/i.test(host);
  } catch {
    return false;
  }
};

const isIpAddress = (value: string): boolean => {
  const ipv4Parts = value.split(".");
  if (ipv4Parts.length === 4) {
    return ipv4Parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
  }
  return value.includes(":")
    && value.replace(/:/g, "").length > 0
    && /^[0-9a-f:]+$/i.test(value)
    && value.split(":").length <= 8;
};

export function createApiKeyFormSchema(messages: { nameRequired: string; nameMax: string; permissionsRequired: string; ipInvalid: string }) {
  return z.object({
    name: z.string().trim().min(1, messages.nameRequired).max(100, messages.nameMax),
    permissions: z.array(z.string()).min(1, messages.permissionsRequired),
    ipWhitelist: z.string().refine((value) => value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .every(isIpAddress), messages.ipInvalid),
    expiresAt: z.string(),
  });
}

export function createWebhookFormSchema(messages: {
  urlInvalid: string;
  descriptionMax: string;
  eventsRequired: string;
}) {
  return z.object({
    url: z.string().trim().refine(isPublicHttpUrl, messages.urlInvalid),
    description: z.string().trim().max(255, messages.descriptionMax),
    events: z.array(z.string()).min(1, messages.eventsRequired),
    status: z.enum(["ACTIVE", "DISABLED"]),
  });
}

export type ApiKeyFormValues = z.infer<ReturnType<typeof createApiKeyFormSchema>>;
export type WebhookFormValues = z.infer<ReturnType<typeof createWebhookFormSchema>>;
