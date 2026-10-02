import { create } from "zustand";
import { User } from "@/types/auth";
import { useAIChatStore } from "@/stores/ai-chat-store";
import { queryClient } from "@/lib/query-client";
import { safeStorage } from "@/lib/storage";

export const GUEST_STORAGE_KEY = "finwise.isGuest";

export const GUEST_USER: User = {
  id: "guest-user-session",
  email: "guest@finwise.local",
  fullName: "Khách trải nghiệm",
  avatarUrl: "",
  avatarPositionX: 50,
  avatarPositionY: 50,
  roleId: "guest-role",
  role: {
    id: "guest-role",
    name: "USER",
  },
  permissions: [
    "WALLET_READ",
    "WALLET_CREATE",
    "WALLET_UPDATE",
    "WALLET_DELETE",
    "CATEGORY_READ",
    "CATEGORY_CREATE",
    "CATEGORY_UPDATE",
    "CATEGORY_DELETE",
    "TRANSACTION_READ",
    "TRANSACTION_CREATE",
    "TRANSACTION_UPDATE",
    "TRANSACTION_DELETE",
    "TRANSFER_READ",
    "TRANSFER_CREATE",
    "BUDGET_READ",
    "BUDGET_CREATE",
    "BUDGET_UPDATE",
    "BUDGET_DELETE",
    "SAVING_GOAL_READ",
    "SAVING_GOAL_CREATE",
    "SAVING_GOAL_UPDATE",
    "SAVING_GOAL_DELETE",
    "REPORT_READ",
    "REPORT_EXPORT",
    "STATEMENT_READ",
    "STATEMENT_CREATE",
    "FORECAST_READ",
    "SIMULATION_READ",
    "ANOMALY_READ",
    "RECURRING_TRANSACTION_READ",
    "RECURRING_TRANSACTION_CREATE",
    "QUERY_EXECUTE",
    "NOTIFICATION_READ",
    "AI_ASSISTANT_USE",
    "DEBT_READ",
    "DEBT_CREATE",
    "DEBT_UPDATE",
    "DEBT_DELETE",
    "DEBT_SETTLE",
    "SUBSCRIPTION_READ",
    "SUBSCRIPTION_MANAGE",
    "BACKUP_EXPORT",
    "BACKUP_IMPORT",
    "HANDOVER_INITIATE",
    "HANDOVER_CLAIM",
  ],
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isGuest: boolean;
  setAuth: (user?: User | null, accessToken?: string, refreshToken?: string) => void;
  setGuestMode: () => void;
  clearAuth: () => void;
  setUser: (user: User | null) => void;
  setInitialized: (initialized: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => {
  // Pre-load tokens from safeStorage
  const accessToken = safeStorage.getItem("accessToken");
  const refreshToken = safeStorage.getItem("refreshToken");
  const initialGuest = !accessToken && safeStorage.getItem(GUEST_STORAGE_KEY) === "true";

  return {
    user: initialGuest ? GUEST_USER : null,
    accessToken,
    refreshToken,
    isAuthenticated: !!accessToken,
    isInitialized: false,
    isGuest: initialGuest,
    setAuth: (user, accessToken, refreshToken) => {
      safeStorage.removeItem(GUEST_STORAGE_KEY);
      if (accessToken) {
        safeStorage.setItem("accessToken", accessToken);
      }
      if (refreshToken) {
        safeStorage.setItem("refreshToken", refreshToken);
      }
      set((state) => ({
        user: user !== undefined ? user : state.user,
        accessToken: accessToken || state.accessToken,
        refreshToken: refreshToken || state.refreshToken,
        isAuthenticated: Boolean(accessToken || state.accessToken || user || state.user),
        isGuest: false,
      }));
    },
    setGuestMode: () => {
      safeStorage.setItem(GUEST_STORAGE_KEY, "true");
      set({
        user: GUEST_USER,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isGuest: true,
      });
    },
    clearAuth: () => {
      safeStorage.removeItem("accessToken");
      safeStorage.removeItem("refreshToken");
      safeStorage.removeItem(GUEST_STORAGE_KEY);
      useAIChatStore.getState().clearMessages();
      queryClient.clear();
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isGuest: false,
      });
    },
    setUser: (user) => {
      set((state) => ({
        user,
        isAuthenticated: Boolean(user || state.accessToken),
        isGuest: false,
      }));
    },
    setInitialized: (isInitialized) => {
      set({ isInitialized });
    },
  };
});
