import { useMutation, useQuery } from "@tanstack/react-query";
import { aiAssistantService } from "@/services/ai-assistant.service";
import {
  AIChatInput,
  AIChatData,
  AIInsightsInput,
  AIInsightsData,
  AIRecommendationsInput,
  AIRecommendationsData,
  CategorizeTransactionInput,
  CategorizeTransactionData,
  ExtractReceiptInput,
  ExtractReceiptData,
  AIServiceResponse,
} from "@/types/ai";

export function useAIChat() {
  return useMutation<AIServiceResponse<AIChatData>, Error, AIChatInput>({
    mutationFn: (input) => aiAssistantService.chat(input),
  });
}

export function useAIInsights(input: AIInsightsInput, enabled = true) {
  return useQuery<AIServiceResponse<AIInsightsData>, Error>({
    queryKey: ["ai-insights", input],
    queryFn: () => aiAssistantService.analyzeInsights(input),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useAIRecommendations(input: AIRecommendationsInput, enabled = true) {
  return useQuery<AIServiceResponse<AIRecommendationsData>, Error>({
    queryKey: ["ai-recommendations", input],
    queryFn: () => aiAssistantService.getRecommendations(input),
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

export function useExtractReceipt() {
  return useMutation<
    AIServiceResponse<ExtractReceiptData>,
    Error,
    { file: File; hints?: ExtractReceiptInput }
  >({
    mutationFn: ({ file, hints }) => aiAssistantService.extractReceipt(file, hints),
  });
}

export function useCategorizeTransaction() {
  return useMutation<AIServiceResponse<CategorizeTransactionData>, Error, CategorizeTransactionInput>({
    mutationFn: (input) => aiAssistantService.categorizeTransaction(input),
  });
}
