export interface FinWiseNavigationState {
  fromNotifications?: boolean;
}

export function isFromNotifications(state: unknown): boolean {
  if (!state || typeof state !== "object") return false;
  return (state as FinWiseNavigationState).fromNotifications === true;
}

