import { create } from "zustand";
import { User } from "@/types/auth";
import { useAIChatStore } from "@/stores/ai-chat-store";
import { queryClient } from "@/lib/query-client";
import { safeStorage } from "@/lib/storage";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  setAuth: (user?: User | null, accessToken?: string, refreshToken?: string) => void;
  clearAuth: () => void;
  setUser: (user: User | null) => void;
  setInitialized: (initialized: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => {
  // Pre-load tokens from safeStorage
  const accessToken = safeStorage.getItem("accessToken");
  const refreshToken = safeStorage.getItem("refreshToken");

  return {
    user: null,
    accessToken,
    refreshToken,
    isAuthenticated: !!accessToken,
    isInitialized: false,
    setAuth: (user, accessToken, refreshToken) => {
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
      }));
    },
    clearAuth: () => {
      safeStorage.removeItem("accessToken");
      safeStorage.removeItem("refreshToken");
      useAIChatStore.getState().clearMessages();
      queryClient.clear();
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
      });
    },
    setUser: (user) => {
      set((state) => ({ user, isAuthenticated: Boolean(user || state.accessToken) }));
    },
    setInitialized: (isInitialized) => {
      set({ isInitialized });
    },
  };
});
