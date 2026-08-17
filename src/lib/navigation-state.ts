export interface FinWiseNavigationState {
  fromNotifications?: boolean;
  fromAIRecommendations?: boolean;
  tab?: "chat" | "insights" | "ocr";
  insightsTab?: "insights" | "recommendations";
}

export function isFromNotifications(state: unknown): boolean {
  if (!state || typeof state !== "object") return false;
  return (state as FinWiseNavigationState).fromNotifications === true;
}

export function isFromAIRecommendations(state: unknown): boolean {
  if (!state || typeof state !== "object") return false;
  return (state as FinWiseNavigationState).fromAIRecommendations === true;
}
