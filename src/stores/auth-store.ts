import { create } from "zustand";
import { User } from "@/types/auth";
import { useAIChatStore } from "@/stores/ai-chat-store";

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
  // Pre-load tokens from localStorage
  const accessToken = localStorage.getItem("accessToken");
  const refreshToken = localStorage.getItem("refreshToken");

  return {
    user: null,
    accessToken,
    refreshToken,
    isAuthenticated: !!accessToken,
    isInitialized: false,
    setAuth: (user, accessToken, refreshToken) => {
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("refreshToken", refreshToken);
      set({
        user,
        accessToken,
        refreshToken,
        isAuthenticated: true,
      });
    },
    clearAuth: () => {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      useAIChatStore.getState().clearMessages();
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
