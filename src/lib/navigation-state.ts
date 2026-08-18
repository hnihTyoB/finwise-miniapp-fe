import type { AIAnalysisScope } from "@/types/ai";

export interface FinWiseNavigationState {
  fromNotifications?: boolean;
  fromAIRecommendations?: boolean;
  fromReports?: boolean;
  tab?: "chat" | "insights" | "ocr";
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
