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
  setAuth: (user: User | null, accessToken: string, refreshToken: string) => void;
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
      safeStorage.setItem("accessToken", accessToken);
      safeStorage.setItem("refreshToken", refreshToken);
      set({
        user,
        accessToken,
        refreshToken,
        isAuthenticated: true,
      });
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
      set({ user });
    },
    setInitialized: (isInitialized) => {
      set({ isInitialized });
    },
  };
});
