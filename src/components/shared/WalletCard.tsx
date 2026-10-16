import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon, QrCodeIcon } from "@/components/ui/icons";
import { formatWalletBalance } from "@/lib/wallet-format";
import { Wallet } from "@/types/wallet";
import { WalletArtwork } from "./WalletArtwork";
import { useI18n } from "@/i18n";

import { SharedWalletBadge } from "@/components/shared-wallets/SharedWalletBadge";
import { MemberAvatarStack } from "@/components/shared-wallets/MemberAvatarStack";

interface WalletCardProps {
  wallet: Wallet;
  onClick: () => void;
  onSetDefault?: () => void;
  isSettingDefault?: boolean;
  onShare?: (wallet: Wallet) => void;
}

export const WalletCard: React.FC<WalletCardProps> = ({
  wallet,
  onClick,
  onSetDefault,
  isSettingDefault = false,
  onShare,
}) => {
  const { intlLocale, t } = useI18n();

  return (
  <Card
    hoverable
    className={`p-4 ${wallet.isArchived ? "opacity-75" : ""}`}
    onClick={onClick}
    role="button"
    tabIndex={0}
    onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onClick();
      }
    }}
  >
    <div className="flex items-center gap-3">
      <WalletArtwork icon={wallet.icon} color={wallet.color} archived={wallet.isArchived} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-baloo text-lg font-bold text-clay-text truncate">{wallet.name}</h3>
          {wallet.isDefault && <Badge type="primary">{t("common.default")}</Badge>}
          {wallet.isShared && <SharedWalletBadge role={wallet.myRole} />}
          {wallet.isArchived && <Badge type="warning">{t("common.archived")}</Badge>}
        </div>
        <p className="font-baloo text-xl font-bold text-clay-primary-dark truncate">
          {formatWalletBalance(wallet.balance, wallet.currency, intlLocale)}
        </p>
        {wallet.isShared && wallet.membersSummary && (
          <div className="flex items-center gap-2 mt-1">
            <MemberAvatarStack
              members={wallet.membersSummary.members.map((m) => ({
                id: m.id,
                name: m.nickname || m.user.fullName,
                avatarUrl: m.user.avatarUrl,
              }))}
              size="sm"
            />
            <span className="text-[11px] text-clay-text-muted">
              {t("sharedWallet.card.memberCount", { count: wallet.membersSummary.totalActiveMembers })}
            </span>
          </div>
        )}
        {wallet.description && <p className="clay-caption truncate mt-0.5">{wallet.description}</p>}
      </div>
      <ChevronRightIcon className="shrink-0 text-clay-text-muted" />
    </div>

    {(!wallet.isArchived) && (
      <div className="mt-3 flex items-center gap-2 pt-2 border-t border-clay-border/30">
        {onShare && (!wallet.isShared || wallet.myRole === "OWNER") && (
          <button
            type="button"
            className="flex-1 flex items-center justify-center gap-1.5 rounded-full bg-clay-primary/10 border border-clay-primary/25 px-3 py-1.5 font-nunito text-xs font-bold text-clay-primary shadow-clay-pressed transition-all duration-200 ease-in-out hover:bg-clay-primary/20"
            onClick={(event) => {
              event.stopPropagation();
              onShare(wallet);
            }}
          >
            <QrCodeIcon size={15} />
            <span>{t("sharedWallet.card.shareQr")}</span>
          </button>
        )}

        {!wallet.isDefault && onSetDefault && (
          <button
            type="button"
            className="flex-1 rounded-full bg-clay-bg px-3 py-1.5 font-nunito text-xs font-bold text-clay-primary-dark shadow-clay-pressed transition-all duration-200 ease-in-out hover:text-clay-primary disabled:opacity-50"
            disabled={isSettingDefault}
            onClick={(event) => {
              event.stopPropagation();
              onSetDefault();
            }}
          >
            {isSettingDefault ? t("common.updating") : t("wallet.setDefault")}
          </button>
        )}
      </div>
    )}
  </Card>
  );
};
