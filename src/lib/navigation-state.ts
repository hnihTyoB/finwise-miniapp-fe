import type { AIAnalysisScope } from "@/types/ai";
import type { TransactionType } from "@/types/category";

export interface FinWiseNavigationState {
  fromNotifications?: boolean;
  fromAIRecommendations?: boolean;
  fromReports?: boolean;
  transactionId?: string;
  transactionTypeFilter?: TransactionType;
  tab?: "chat" | "insights";
  insightsTab?: "insights" | "recommendations";
  analysisScope?: AIAnalysisScope;
}

export function isFromNotifications(state: unknown): boolean {
  if (!state || typeof state !== "object") return false;
  return (state as FinWiseNavigationState).fromNotifications === true;
}

export function isFromAIRecommendations(state: unknown): boolean {
  if (!state || typeof state !== "object") return false;
  return (state as FinWiseNavigationState).fromAIRecommendations === true;
}

export function isFromReports(state: unknown): boolean {
  if (!state || typeof state !== "object") return false;
  return (state as FinWiseNavigationState).fromReports === true;
}

export function getTransactionTypeFilter(state: unknown): TransactionType | undefined {
  if (!state || typeof state !== "object") return undefined;
  const value = (state as FinWiseNavigationState).transactionTypeFilter;
  return value === "INCOME" || value === "EXPENSE" ? value : undefined;
}

export function getTransactionId(state: unknown): string | undefined {
  if (!state || typeof state !== "object") return undefined;
  const value = (state as FinWiseNavigationState).transactionId;
  return typeof value === "string" && value.trim() ? value : undefined;
}
