import type { AIAnalysisScope } from "@/types/ai";
import type { TransactionType } from "@/types/category";

export interface FinWiseNavigationState {
  fromNotifications?: boolean;
  fromAIRecommendations?: boolean;
  fromReports?: boolean;
  transactionId?: string;
  scheduleId?: string;
  transactionTypeFilter?: TransactionType;
  categoryIdFilter?: string;
  walletIdFilter?: string;
  dateFromFilter?: string;
  dateToFilter?: string;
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

export function getScheduleId(state: unknown): string | undefined {
  if (!state || typeof state !== "object") return undefined;
  const value = (state as FinWiseNavigationState).scheduleId;
  return typeof value === "string" && value.trim() ? value : undefined;
}

export function getCategoryIdFilter(state: unknown): string | undefined {
  if (!state || typeof state !== "object") return undefined;
  const value = (state as FinWiseNavigationState).categoryIdFilter;
  return typeof value === "string" && value.trim() ? value : undefined;
}

export function getWalletIdFilter(state: unknown): string | undefined {
  if (!state || typeof state !== "object") return undefined;
  const value = (state as FinWiseNavigationState).walletIdFilter;
  return typeof value === "string" && value.trim() ? value : undefined;
}

export function getDateFromFilter(state: unknown): string | undefined {
  if (!state || typeof state !== "object") return undefined;
  const value = (state as FinWiseNavigationState).dateFromFilter;
  return typeof value === "string" && value.trim() ? value : undefined;
}

export function getDateToFilter(state: unknown): string | undefined {
  if (!state || typeof state !== "object") return undefined;
  const value = (state as FinWiseNavigationState).dateToFilter;
  return typeof value === "string" && value.trim() ? value : undefined;
}

