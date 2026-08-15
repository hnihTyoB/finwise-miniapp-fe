import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reminderService } from "@/services/reminder.service";
import { CreateReminderInput, ReminderQuery, UpdateReminderInput } from "@/types/reminder";
import { notificationKeys } from "./use-notifications";

export const reminderKeys = {
  all: ["reminders"] as const,
  lists: () => [...reminderKeys.all, "list"] as const,
  list: (query: ReminderQuery) => [...reminderKeys.lists(), query] as const,
};

export function useReminders(query: ReminderQuery, enabled = true) {
  return useQuery({
    queryKey: reminderKeys.list(query),
    queryFn: () => reminderService.getReminders(query),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    refetchInterval: enabled ? 30_000 : false,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

function useReminderMutation<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
        queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
      ]);
    },
  });
}

export function useCreateReminder() {
  return useReminderMutation((input: CreateReminderInput) => reminderService.create(input));
}

export function useUpdateReminder() {
  return useReminderMutation(({ id, input }: { id: string; input: UpdateReminderInput }) => reminderService.update(id, input));
}

export function useDeleteReminder() {
  return useReminderMutation((id: string) => reminderService.remove(id));
}
