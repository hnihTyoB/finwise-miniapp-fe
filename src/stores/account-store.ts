import { create } from "zustand";
import { User } from "@/types/auth";
import { SavedAccount, AccountSwitcherState } from "@/types/account";
import { safeStorage } from "@/lib/storage";
import { encryptToken, decryptToken } from "@/lib/account-crypto";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "./auth-store";
import { queryClient } from "@/lib/query-client";

export const SAVED_ACCOUNTS_STORAGE_KEY = "finwise.savedAccounts";
const MAX_SAVED_ACCOUNTS = 5;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function loadSavedAccounts(): SavedAccount[] {
  try {
    const raw = safeStorage.getItem(SAVED_ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch (error) {
    console.warn("[AccountStore] Failed to load saved accounts:", error);
    return [];
  }
}

function persistSavedAccounts(accounts: SavedAccount[]): void {
  try {
    safeStorage.setItem(SAVED_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch (error) {
    console.warn("[AccountStore] Failed to persist saved accounts:", error);
  }
}

export const useAccountStore = create<AccountSwitcherState>((set, get) => ({
  savedAccounts: loadSavedAccounts(),
  isSwitching: false,
  targetSwitchUser: null,

  addOrUpdateAccount: async (user: User, refreshToken: string) => {
    if (!user || !user.id || !refreshToken) return;

    try {
      const { encrypted, iv } = await encryptToken(refreshToken);
      const now = new Date().toISOString();
      const tokenExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString();

      const existingAccounts = get().savedAccounts;
      const existingIndex = existingAccounts.findIndex((acc) => acc.id === user.id);

      let updatedList: SavedAccount[] = [];

      if (existingIndex >= 0) {
        // Update existing entry and set to current
        updatedList = existingAccounts.map((acc, index) => {
          if (index === existingIndex) {
            return {
              ...acc,
              email: user.email,
              phoneNumber: user.phoneNumber,
              fullName: user.fullName,
              avatarUrl: user.avatarUrl,
              avatarPositionX: user.avatarPositionX,
              avatarPositionY: user.avatarPositionY,
              roleName: user.role?.name || "USER",
              encryptedRefreshToken: encrypted,
              tokenIv: iv,
              tokenExpiresAt,
              lastActiveAt: now,
              isCurrent: true,
              isExpired: false,
            };
          }
          return { ...acc, isCurrent: false };
        });
      } else {
        // New account
        const otherAccounts = existingAccounts.map((acc) => ({ ...acc, isCurrent: false }));

        // Apply LRU Eviction if max accounts reached (evict non-current account with oldest lastActiveAt)
        if (otherAccounts.length >= MAX_SAVED_ACCOUNTS) {
          otherAccounts.sort((a, b) => new Date(a.lastActiveAt).getTime() - new Date(b.lastActiveAt).getTime());
          // Remove the oldest
          otherAccounts.shift();
        }

        const newEntry: SavedAccount = {
          id: user.id,
          email: user.email,
          phoneNumber: user.phoneNumber,
          fullName: user.fullName,
          avatarUrl: user.avatarUrl,
          avatarPositionX: user.avatarPositionX,
          avatarPositionY: user.avatarPositionY,
          roleName: user.role?.name || "USER",
          encryptedRefreshToken: encrypted,
          tokenIv: iv,
          tokenExpiresAt,
          lastActiveAt: now,
          isCurrent: true,
          isExpired: false,
        };

        updatedList = [newEntry, ...otherAccounts];
      }

      // Sort by lastActiveAt descending
      updatedList.sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime());

      set({ savedAccounts: updatedList });
      persistSavedAccounts(updatedList);
    } catch (err) {
      console.error("[AccountStore] addOrUpdateAccount error:", err);
    }
  },

  updateActiveRefreshToken: async (refreshToken: string) => {
    if (!refreshToken) return;
    try {
      const { encrypted, iv } = await encryptToken(refreshToken);
      const tokenExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString();
      const now = new Date().toISOString();

      const updatedList = get().savedAccounts.map((acc) => {
        if (acc.isCurrent) {
          return {
            ...acc,
            encryptedRefreshToken: encrypted,
            tokenIv: iv,
            tokenExpiresAt,
            lastActiveAt: now,
            isExpired: false,
          };
        }
        return acc;
      });

      set({ savedAccounts: updatedList });
      persistSavedAccounts(updatedList);
    } catch (err) {
      console.warn("[AccountStore] updateActiveRefreshToken error:", err);
    }
  },

  switchAccount: async (userId: string) => {
    const account = get().savedAccounts.find((acc) => acc.id === userId);
    if (!account) {
      return { success: false, error: "Tài khoản không tồn tại" };
    }

    if (account.isCurrent) {
      return { success: true };
    }

    set({
      isSwitching: true,
      targetSwitchUser: {
        id: account.id,
        fullName: account.fullName || undefined,
        email: account.email,
        avatarUrl: account.avatarUrl,
        avatarPositionX: account.avatarPositionX,
        avatarPositionY: account.avatarPositionY,
      },
    });

    try {
      // 1. Decrypt refresh token
      const rawRefreshToken = await decryptToken(account.encryptedRefreshToken, account.tokenIv);

      // 2. Call backend /auth/switch
      const response = await authService.switchAccount({ refreshToken: rawRefreshToken });

      if (response.success && response.data) {
        const { user, accessToken, refreshToken } = response.data;

        // 3. Encrypt new rotated refresh token
        const { encrypted, iv } = await encryptToken(refreshToken);
        const now = new Date().toISOString();
        const tokenExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString();

        // 4. Update saved accounts list
        const updatedList = get().savedAccounts.map((acc) => {
          if (acc.id === user.id) {
            return {
              ...acc,
              email: user.email,
              phoneNumber: user.phoneNumber,
              fullName: user.fullName,
              avatarUrl: user.avatarUrl,
              avatarPositionX: user.avatarPositionX,
              avatarPositionY: user.avatarPositionY,
              roleName: user.role?.name || "USER",
              encryptedRefreshToken: encrypted,
              tokenIv: iv,
              tokenExpiresAt,
              lastActiveAt: now,
              isCurrent: true,
              isExpired: false,
            };
          }
          return { ...acc, isCurrent: false };
        });

        updatedList.sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime());

        // 5. Purge React Query cache so no previous data leaks
        queryClient.clear();

        // 6. Update Auth Store
        useAuthStore.getState().setAuth(user, accessToken, refreshToken);

        set({
          savedAccounts: updatedList,
          isSwitching: false,
          targetSwitchUser: null,
        });
        persistSavedAccounts(updatedList);

        return { success: true };
      } else {
        throw new Error(response.message || "Switch failed");
      }
    } catch (error: any) {
      const is401 = error?.response?.status === 401;
      const isDecryptionFailed = error?.message === "DECRYPTION_FAILED";

      if (is401 || isDecryptionFailed) {
        // Mark account as expired so user can re-authenticate
        const updatedList = get().savedAccounts.map((acc) => {
          if (acc.id === userId) {
            return { ...acc, isExpired: true };
          }
          return acc;
        });
        set({
          savedAccounts: updatedList,
          isSwitching: false,
          targetSwitchUser: null,
        });
        persistSavedAccounts(updatedList);
        return { success: false, error: "EXPIRED" };
      }

      set({
        isSwitching: false,
        targetSwitchUser: null,
      });

      return {
        success: false,
        error: error?.message || "Lỗi chuyển đổi tài khoản",
      };
    }
  },

  removeSavedAccount: async (userId: string) => {
    const list = get().savedAccounts.filter((acc) => acc.id !== userId);
    set({ savedAccounts: list });
    persistSavedAccounts(list);
  },

  logoutCurrentAccount: async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore logout API failures
    }

    const currentAccounts = get().savedAccounts;
    const currentActive = currentAccounts.find((acc) => acc.isCurrent);
    const remaining = currentAccounts.filter((acc) => acc.id !== currentActive?.id);

    set({ savedAccounts: remaining });
    persistSavedAccounts(remaining);
    queryClient.clear();

    if (remaining.length > 0) {
      // Auto-switch to next available account
      const nextAccount = remaining[0];
      const result = await get().switchAccount(nextAccount.id);
      if (result.success) {
        return true;
      }
    }

    // No remaining accounts or auto-switch failed
    useAuthStore.getState().clearAuth();
    return false;
  },

  clearAllAccounts: () => {
    set({ savedAccounts: [], isSwitching: false, targetSwitchUser: null });
    safeStorage.removeItem(SAVED_ACCOUNTS_STORAGE_KEY);
    queryClient.clear();
    useAuthStore.getState().clearAuth();
  },
}));
