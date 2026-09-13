import axios from "axios";
import { apiClient } from "@/lib/api-client";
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
  AIExchangeRateInput,
  AIExchangeRateData,
  AIServiceResponse,
} from "@/types/ai";

export class AIAssistantError extends Error {
  public status?: number;
  public code?: string;
  public retryAfterSeconds?: number;

  constructor(message: string, status?: number, code?: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "AIAssistantError";
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function handleAIError(error: unknown): never {
  if (axios.isAxiosError(error) && error.response) {
    const status = error.response.status;
    const data = error.response.data as { message?: string; code?: string } | undefined;
    const headers = error.response.headers;

    if (status === 429) {
      const retryHeader = headers?.["retry-after"] as string | undefined;
      const retryAfter = retryHeader ? parseInt(retryHeader, 10) : 30;
      throw new AIAssistantError(
        data?.message || "AI request limit exceeded, please try again later",
        429,
        data?.code || "AI_RATE_LIMIT_EXCEEDED",
        isNaN(retryAfter) ? 30 : retryAfter
      );
    }

    throw new AIAssistantError(
      data?.message || "An error occurred with AI Assistant",
      status,
      data?.code
    );
  }

  if (error instanceof Error) {
    throw new AIAssistantError(error.message || "Network error while calling AI Assistant");
  }

  throw new AIAssistantError("Network error while calling AI Assistant");
}

export const aiAssistantService = {
  async chat(input: AIChatInput): Promise<AIServiceResponse<AIChatData>> {
    try {
      const response = await apiClient.post<AIServiceResponse<AIChatData>>(
        "/ai-assistant/chat",
        input,
        {
        timeout: 45000,
        }
      );
      return response.data;
    } catch (error) {
      return handleAIError(error);
    }
  },

  async analyzeInsights(input: AIInsightsInput): Promise<AIServiceResponse<AIInsightsData>> {
    try {
      const response = await apiClient.post<AIServiceResponse<AIInsightsData>>(
        "/ai-assistant/insights/analyze",
        input,
        { timeout: 45000 }
      );
      return response.data;
    } catch (error) {
      return handleAIError(error);
    }
  },

  async getRecommendations(
    input: AIRecommendationsInput
  ): Promise<AIServiceResponse<AIRecommendationsData>> {
    try {
      const response = await apiClient.post<AIServiceResponse<AIRecommendationsData>>(
        "/ai-assistant/recommendations",
        input,
        { timeout: 45000 }
      );
      return response.data;
    } catch (error) {
      return handleAIError(error);
    }
  },

  async extractReceipt(
    file: File,
    hints?: ExtractReceiptInput
  ): Promise<AIServiceResponse<ExtractReceiptData>> {
    try {
      const formData = new FormData();
      formData.append("receipt", file);
      if (hints?.languageHint) {
        formData.append("languageHint", hints.languageHint);
      }
      if (hints?.currencyHint) {
        formData.append("currencyHint", hints.currencyHint);
      }

      const response = await apiClient.post<AIServiceResponse<ExtractReceiptData>>(
        "/ai-assistant/receipts/extract",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          timeout: 60000,
        }
      );
      return response.data;
    } catch (error) {
      return handleAIError(error);
    }
  },

  async categorizeTransaction(
    input: CategorizeTransactionInput
  ): Promise<AIServiceResponse<CategorizeTransactionData>> {
    try {
      const response = await apiClient.post<AIServiceResponse<CategorizeTransactionData>>(
        "/ai-assistant/categorize",
        input,
        { timeout: 30000 }
      );
      return response.data;
    } catch (error) {
      return handleAIError(error);
    }
  },

  async getExchangeRate(
    input: AIExchangeRateInput
  ): Promise<AIServiceResponse<AIExchangeRateData>> {
    try {
      const response = await apiClient.post<AIServiceResponse<AIExchangeRateData>>(
        "/ai-assistant/exchange-rate",
        input,
        { timeout: 30000 }
      );
      return response.data;
    } catch (error) {
      return handleAIError(error);
    }
  },
};

