export type WalletMemberRole = 'OWNER' | 'MEMBER' | 'VIEWER';

export type WalletMemberStatus = 'ACTIVE' | 'LEFT' | 'REMOVED';

export type WalletInvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';

export type SpendingScope = 'ALL' | 'PERSONAL' | 'SHARED';

export interface WalletMemberUser {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  email?: string | null;
  phoneNumber?: string | null;
}

export interface WalletMember {
  id: string;
  walletId: string;
  userId: string;
  role: WalletMemberRole;
  nickname: string | null;
  status: WalletMemberStatus;
  monthlySpendingLimit: string | null;
  currentMonthSpent: string;
  remainingLimit: string | null;
  joinedAt: string;
  user: WalletMemberUser;
}

export interface WalletInvitation {
  id: string;
  walletId: string;
  inviterId: string;
  role: WalletMemberRole;
  inviteCode: string;
  qrCodeDataUrl: string;
  status: WalletInvitationStatus;
  expiresAt: string;
  createdAt: string;
  wallet?: {
    id: string;
    name: string;
  };
  inviter?: {
    fullName: string | null;
  };
}

export interface InvitationPreview {
  walletId: string;
  walletName: string;
  inviterName: string;
  inviterAvatar: string | null;
  role: WalletMemberRole;
  activeMemberCount: number;
  expiresAt: string;
}

export interface SharedWalletMemberAnalytics {
  userId: string;
  name?: string;
  fullName?: string | null;
  avatarUrl: string | null;
  nickname?: string | null;
  role: WalletMemberRole;
  totalSpent: string;
  spentAmount?: string;
  percentage?: number;
  spendingPercentage: string;
  transactionCount: number;
  monthlySpendingLimit?: string | null;
  monthlyLimit?: string | null;
  limitUsagePercentage?: number | null;
}

export interface SharedWalletSettlementItem {
  userId: string;
  fullName: string | null;
  totalInjected: string;
  totalSpent: string;
  netBalance: string;
}

export interface SharedWalletAnalytics {
  walletId: string;
  walletName: string;
  currency: string;
  period?: { from: string; to: string };
  periodFrom: string;
  periodTo: string;
  totalSpent: string;
  totalExpense?: string;
  totalIncome: string;
  memberBreakdown: SharedWalletMemberAnalytics[];
  settlementSummary?: SharedWalletSettlementItem[];
}

export interface CreateInvitationInput {
  role?: WalletMemberRole;
  expiresInDays?: number;
}

export interface AcceptInvitationInput {
  inviteCode: string;
  nickname?: string;
}

export interface UpdateMemberInput {
  role?: WalletMemberRole;
  nickname?: string | null;
  monthlySpendingLimit?: string | null;
}
