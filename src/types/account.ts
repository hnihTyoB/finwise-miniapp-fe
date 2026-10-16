import { User } from "./auth";

export interface SavedAccount {
  id: string; // userId (UUID)
  email: string | null;
  phoneNumber?: string | null;
  fullName: string | null;
  avatarUrl?: string | null;
  avatarPositionX?: number;
  avatarPositionY?: number;
  roleName: string;
  encryptedRefreshToken: string; // Encrypted with AES-GCM
  tokenIv: string; // Initialization vector in hex
  tokenExpiresAt: string; // ISO string (7 days)
  lastActiveAt: string; // ISO string (used for LRU eviction)
  isCurrent: boolean;
  isExpired?: boolean;
}

export interface AccountSwitcherState {
  savedAccounts: SavedAccount[];
  isSwitching: boolean;
  targetSwitchUser: {
    id?: string;
    fullName?: string;
    email?: string | null;
    avatarUrl?: string | null;
    avatarPositionX?: number;
    avatarPositionY?: number;
  } | null;
  addOrUpdateAccount: (user: User, refreshToken: string) => Promise<void>;
  updateActiveRefreshToken: (refreshToken: string) => Promise<void>;
  switchAccount: (userId: string) => Promise<{ success: boolean; error?: string }>;
  removeSavedAccount: (userId: string) => Promise<void>;
  logoutCurrentAccount: () => Promise<boolean>;
  clearAllAccounts: () => void;
}
