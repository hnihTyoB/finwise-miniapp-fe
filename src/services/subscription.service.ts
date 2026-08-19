import { apiClient } from "@/lib/api-client";
import {
  ConvertSubscriptionInput,
  DiscoveryReport,
  SubscriptionResponse,
} from "@/types/subscription";
import { Reminder } from "@/types/reminder";

function ensureSuccess<T>(response: SubscriptionResponse<T>): SubscriptionResponse<T> {
  if (response.success === false) {
    throw new Error(response.message || "Subscription request failed");
  }
  return response;
}

export const subscriptionService = {
  async discover(): Promise<SubscriptionResponse<DiscoveryReport>> {
    const response = await apiClient.get<SubscriptionResponse<DiscoveryReport>>(
      "/subscriptions/discover",
    );
    return ensureSuccess(response.data);
  },

  async convertToReminder(input: ConvertSubscriptionInput): Promise<SubscriptionResponse<Reminder>> {
    const response = await apiClient.post<SubscriptionResponse<Reminder>>(
      "/subscriptions/convert-to-reminder",
      input,
    );
    return ensureSuccess(response.data);
  },
};
