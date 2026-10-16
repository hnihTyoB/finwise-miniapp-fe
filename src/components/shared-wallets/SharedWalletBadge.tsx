import React from "react";
import { WalletMemberRole } from "@/types/shared-wallet";
import { UsersIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";

interface SharedWalletBadgeProps {
  role?: WalletMemberRole;
  showIcon?: boolean;
  className?: string;
}

export const SharedWalletBadge: React.FC<SharedWalletBadgeProps> = ({
  role,
  showIcon = true,
  className = "",
}) => {
  const { t } = useI18n();

  const roleConfig: Record<
    WalletMemberRole,
    { label: string; bg: string; text: string; border: string }
  > = {
    OWNER: {
      label: t("sharedWallet.badge.owner"),
      bg: "bg-clay-badge-primary-bg",
      text: "text-clay-badge-primary-text",
      border: "border-clay-badge-primary-border",
    },
    MEMBER: {
      label: t("sharedWallet.badge.member"),
      bg: "bg-clay-badge-income-bg",
      text: "text-clay-badge-income-text",
      border: "border-clay-badge-income-border",
    },
    VIEWER: {
      label: t("sharedWallet.badge.viewer"),
      bg: "bg-clay-badge-warning-bg",
      text: "text-clay-badge-warning-text",
      border: "border-clay-badge-warning-border",
    },
  };

  if (!role) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-nunito font-bold rounded-full bg-clay-badge-info-bg text-clay-badge-info-text border border-clay-badge-info-border shadow-sm ${className}`}
      >
        {showIcon && <UsersIcon size={13} className="text-current" />}
        <span>{t("sharedWallet.scope.shared")}</span>
      </span>
    );
  }

  const current = roleConfig[role];

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-nunito font-bold rounded-full ${current.bg} ${current.text} border ${current.border} shadow-sm ${className}`}
    >
      {showIcon && <UsersIcon size={13} className="text-current" />}
      <span>{current.label}</span>
    </span>
  );
};
