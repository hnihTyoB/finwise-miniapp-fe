import React, { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { UserPlusIcon, LeaveIcon, UsersIcon, QrCodeIcon } from "@/components/ui/icons";
import { SharedWalletBadge } from "./SharedWalletBadge";
import { InviteMemberModal } from "./InviteMemberModal";
import {
  WalletMember,
  WalletMemberRole,
} from "@/types/shared-wallet";
import {
  useCancelInvitation,
  useLeaveSharedWallet,
  useRemoveMember,
  useSharedWalletInvitations,
  useSharedWalletMembers,
  useUpdateMember,
} from "@/hooks/use-shared-wallets";
import { useI18n } from "@/i18n";

interface WalletMembersTabProps {
  walletId: string;
  walletName: string;
  myRole?: WalletMemberRole;
  currency: string;
  onWalletLeft?: () => void;
}

export const WalletMembersTab: React.FC<WalletMembersTabProps> = ({
  walletId,
  walletName,
  myRole = "MEMBER",
  currency,
  onWalletLeft,
}) => {
  const { t, formatDate } = useI18n();
  const isOwner = myRole === "OWNER";
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<WalletMember | null>(null);
  const [editLimit, setEditLimit] = useState("");
  const [editNickname, setEditNickname] = useState("");
  const [editRole, setEditRole] = useState<WalletMemberRole>("MEMBER");
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  const { data: membersRes, isLoading } = useSharedWalletMembers(walletId);
  const { data: invitationsRes } = useSharedWalletInvitations(walletId);
  const updateMutation = useUpdateMember(walletId);
  const removeMutation = useRemoveMember(walletId);
  const cancelInviteMutation = useCancelInvitation(walletId);
  const leaveMutation = useLeaveSharedWallet(walletId);

  const members = membersRes?.data || [];
  const invitations = invitationsRes?.data || [];

  const handleOpenEdit = (m: WalletMember) => {
    setEditingMember(m);
    setEditNickname(m.nickname || "");
    setEditLimit(m.monthlySpendingLimit || "");
    setEditRole(m.role);
  };

  const handleSaveEdit = async () => {
    if (!editingMember) return;
    try {
      await updateMutation.mutateAsync({
        memberId: editingMember.id,
        input: {
          role: editRole,
          nickname: editNickname.trim() || null,
          monthlySpendingLimit: editLimit.trim() || null,
        },
      });
      setEditingMember(null);
    } catch (err) {
      console.error("Failed to update member:", err);
    }
  };

  const handleRemove = async (memberId: string) => {
    if (!confirm(t("sharedWallet.membersTab.confirmRemovePrompt"))) return;
    try {
      await removeMutation.mutateAsync(memberId);
    } catch (err) {
      console.error("Failed to remove member:", err);
    }
  };

  const handleLeave = async () => {
    try {
      await leaveMutation.mutateAsync();
      setConfirmLeaveOpen(false);
      if (onWalletLeft) {
        onWalletLeft();
      }
    } catch (err) {
      console.error("Failed to leave wallet:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 p-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-20 rounded-clay bg-clay-bg/60 border border-clay-border animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Action Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-baloo text-lg font-bold text-clay-text flex items-center gap-2">
            <UsersIcon size={20} className="text-clay-primary" />
            <span>{t("sharedWallet.membersTab.title", { count: members.length })}</span>
          </h3>
          <p className="text-xs text-clay-text-muted">
            {t("sharedWallet.membersTab.subtitle")}
          </p>
        </div>

        {isOwner && (
          <Button
            variant="primary"
            onClick={() => setIsInviteOpen(true)}
            className="flex items-center gap-1.5 !py-2 !px-3 shadow-clay-raised"
          >
            <QrCodeIcon size={16} />
            <span>{t("sharedWallet.membersTab.createInviteBtn")}</span>
          </Button>
        )}
      </div>

      {/* Members List */}
      <div className="flex flex-col gap-3">
        {members.map((m) => {
          const isTargetOwner = m.role === "OWNER";
          const currentSpentNum = Number(m.currentMonthSpent || 0);
          const limitNum = m.monthlySpendingLimit ? Number(m.monthlySpendingLimit) : null;
          const usagePercent = limitNum && limitNum > 0
            ? Math.min(100, Math.round((currentSpentNum / limitNum) * 100))
            : 0;

          return (
            <Card
              key={m.id}
              className="flex flex-col gap-3 !p-4 border border-clay-border/80 shadow-clay-raised hover:shadow-clay-hover transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={m.user.avatarUrl || undefined}
                    alt={m.user.fullName || "Member"}
                    size="md"
                  />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="font-baloo font-bold text-clay-text text-base">
                        {m.nickname || m.user.fullName || t("sharedWallet.analytics.defaultMemberName")}
                      </span>
                      {m.nickname && m.user.fullName && (
                        <span className="text-xs text-clay-text-muted">
                          ({m.user.fullName})
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-clay-text-muted">
                      {formatDate(m.joinedAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <SharedWalletBadge role={m.role} />
                  {isOwner && !isTargetOwner && (
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(m)}
                      className="p-1.5 rounded-clay-sm text-clay-text-muted hover:text-clay-primary hover:bg-clay-bg transition-all text-xs font-bold"
                    >
                      {t("common.edit")}
                    </button>
                  )}
                </div>
              </div>

              {/* Monthly Spending Quota */}
              {!isTargetOwner && (
                <div className="flex flex-col gap-1.5 pt-2 border-t border-clay-border/40">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-clay-text-muted">
                      {t("sharedWallet.membersTab.spent")}:
                    </span>
                    <span className="font-bold text-clay-text">
                      {currentSpentNum.toLocaleString("vi-VN")} {currency}
                      {limitNum ? (
                        <span className="text-clay-text-muted font-normal">
                          {" "}/ {limitNum.toLocaleString("vi-VN")} {currency}
                        </span>
                      ) : (
                        <span className="text-clay-income font-normal ml-1">
                          ({t("sharedWallet.membersTab.unlimited")})
                        </span>
                      )}
                    </span>
                  </div>

                  {limitNum !== null && limitNum > 0 && (
                    <ProgressBar
                      value={usagePercent}
                      type={usagePercent >= 90 ? "expense" : usagePercent >= 75 ? "warning" : "primary"}
                    />
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Pending Invitations Section (Owner only) */}
      {isOwner && invitations.length > 0 && (
        <div className="flex flex-col gap-2.5 mt-2">
          <h4 className="text-xs font-bold text-clay-text uppercase tracking-wider">
            {t("sharedWallet.membersTab.pendingInvites", { count: invitations.length })}
          </h4>
          <div className="flex flex-col gap-2">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between p-3 rounded-clay-sm bg-clay-surface border border-clay-border/80 shadow-clay-raised text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-clay-primary text-sm tracking-wider">
                    {inv.inviteCode}
                  </span>
                  <SharedWalletBadge role={inv.role} />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-clay-text-muted text-[11px]">
                    {t("sharedWallet.membersTab.inviteExpires", { date: formatDate(inv.expiresAt) })}
                  </span>
                  <button
                    type="button"
                    onClick={() => cancelInviteMutation.mutate(inv.id)}
                    className="text-clay-expense hover:underline font-bold"
                  >
                    {t("sharedWallet.membersTab.cancelInvite")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Leave Wallet Button for non-owners */}
      {!isOwner && (
        <div className="mt-4 pt-4 border-t border-clay-border/60">
          <Button
            variant="danger"
            onClick={() => setConfirmLeaveOpen(true)}
            className="w-full flex items-center justify-center gap-2"
          >
            <LeaveIcon size={18} />
            <span>{t("sharedWallet.membersTab.leaveWallet")}</span>
          </Button>
        </div>
      )}

      {/* Edit Member Modal */}
      <Modal
        isOpen={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={t("sharedWallet.membersTab.editMemberTitle", { name: editingMember?.nickname || editingMember?.user.fullName || "" })}
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-clay-text uppercase tracking-wider">
              {t("sharedWallet.membersTab.nickname")}
            </label>
            <Input
              value={editNickname}
              onChange={(e) => setEditNickname(e.target.value)}
              placeholder={t("sharedWallet.membersTab.nicknamePlaceholder")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-clay-text uppercase tracking-wider">
              {t("sharedWallet.membersTab.role")}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEditRole("MEMBER")}
                className={`py-2 text-xs font-bold rounded-clay-sm border transition-all ${
                  editRole === "MEMBER"
                    ? "bg-clay-primary/10 border-clay-primary text-clay-primary shadow-clay-pressed"
                    : "bg-clay-surface border-clay-border text-clay-text"
                }`}
              >
                {t("sharedWallet.inviteModal.roleMember")}
              </button>
              <button
                type="button"
                onClick={() => setEditRole("VIEWER")}
                className={`py-2 text-xs font-bold rounded-clay-sm border transition-all ${
                  editRole === "VIEWER"
                    ? "bg-clay-warning/10 border-clay-warning text-clay-warning shadow-clay-pressed"
                    : "bg-clay-surface border-clay-border text-clay-text"
                }`}
              >
                {t("sharedWallet.inviteModal.roleViewer")}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-clay-text uppercase tracking-wider">
              {t("sharedWallet.membersTab.monthlySpendingLimit")} ({currency})
            </label>
            <Input
              value={editLimit}
              onChange={(e) => setEditLimit(e.target.value)}
              placeholder={t("sharedWallet.membersTab.monthlySpendingLimitPlaceholder")}
              type="number"
            />
            <span className="text-[11px] text-clay-text-muted">
              {t("sharedWallet.membersTab.monthlySpendingLimitHint")}
            </span>
          </div>

          <div className="flex gap-2 mt-2">
            <Button
              variant="danger"
              onClick={() => editingMember && handleRemove(editingMember.id)}
              className="flex-1"
            >
              {t("sharedWallet.membersTab.removeMember")}
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveEdit}
              disabled={updateMutation.isPending}
              className="flex-1"
            >
              {updateMutation.isPending
                ? t("sharedWallet.membersTab.saving")
                : t("sharedWallet.membersTab.saveChanges")}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Leave Wallet Confirmation Modal */}
      <Modal
        isOpen={confirmLeaveOpen}
        onClose={() => setConfirmLeaveOpen(false)}
        title={t("sharedWallet.membersTab.confirmLeaveTitle")}
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-clay-text leading-relaxed">
            {t("sharedWallet.membersTab.confirmLeaveMessage", { name: walletName })}
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => setConfirmLeaveOpen(false)}
              className="flex-1"
            >
              {t("sharedWallet.membersTab.cancel")}
            </Button>
            <Button
              variant="danger"
              onClick={handleLeave}
              disabled={leaveMutation.isPending}
              className="flex-1"
            >
              {leaveMutation.isPending
                ? t("sharedWallet.membersTab.leaving")
                : t("sharedWallet.membersTab.confirmLeave")}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Invite Modal */}
      <InviteMemberModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        walletId={walletId}
        walletName={walletName}
      />
    </div>
  );
};
