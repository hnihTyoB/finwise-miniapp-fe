import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { subscriptionService } from "@/services/subscription.service";
import { ConvertSubscriptionInput } from "@/types/subscription";
import { reminderKeys } from "@/hooks/use-reminders";

export const SUBSCRIPTION_QUERY_KEYS = {
  all: ["subscriptions"] as const,
  discover: ["subscriptions", "discover"] as const,
};

export function useDiscoveredSubscriptions(enabled = true) {
  return useQuery({
    queryKey: SUBSCRIPTION_QUERY_KEYS.discover,
    queryFn: () => subscriptionService.discover(),
    enabled,
    staleTime: 60 * 1000,
  });
}

export function useConvertToReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ConvertSubscriptionInput) => subscriptionService.convertToReminder(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: SUBSCRIPTION_QUERY_KEYS.all }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
      ]);
    },
  });
}
