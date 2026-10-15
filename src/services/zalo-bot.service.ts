import { apiClient } from "@/lib/api-client";

export interface ZaloLinkCodeData {
  linkCode: string;
  expiresInSeconds: number;
  botId?: string;
  botUsername: string;
  botDisplayName: string;
  deepLinkUrl: string;
  instruction: string;
}

export interface ZaloLinkStatusData {
  linked: boolean;
  zaloBotChatId: string | null;
  channels: string[];
}

export const zaloBotService = {
  async createLinkCode(): Promise<ZaloLinkCodeData> {
    const response = await apiClient.post<{ success: boolean; data: ZaloLinkCodeData }>("/zalo-bot/link-code");
    return response.data.data;
  },

  async getLinkStatus(): Promise<ZaloLinkStatusData> {
    const response = await apiClient.get<{ success: boolean; data: ZaloLinkStatusData }>("/zalo-bot/link-status");
    return response.data.data;
  },

  async unlink(): Promise<boolean> {
    const response = await apiClient.post<{ success: boolean }>("/zalo-bot/unlink");
    return response.data.success;
  },
};
