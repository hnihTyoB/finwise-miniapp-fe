import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";
import { formatWalletBalance } from "@/lib/wallet-format";
import { Wallet } from "@/types/wallet";
import { WalletArtwork } from "./WalletArtwork";
import { useI18n } from "@/i18n";

interface WalletCardProps {
  wallet: Wallet;
  onClick: () => void;
  onSetDefault?: () => void;
  isSettingDefault?: boolean;
}

export const WalletCard: React.FC<WalletCardProps> = ({
  wallet,
  onClick,
  onSetDefault,
  isSettingDefault = false,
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
          {wallet.isArchived && <Badge type="warning">{t("common.archived")}</Badge>}
        </div>
        <p className="font-baloo text-xl font-bold text-clay-primary-dark truncate">
          {formatWalletBalance(wallet.balance, wallet.currency, intlLocale)}
        </p>
        {wallet.description && <p className="clay-caption truncate mt-0.5">{wallet.description}</p>}
      </div>
      <ChevronRightIcon className="shrink-0 text-clay-text-muted" />
    </div>

    {!wallet.isDefault && !wallet.isArchived && onSetDefault && (
      <button
        type="button"
        className="mt-3 w-full rounded-full bg-clay-bg px-3 py-2 font-nunito text-xs font-bold text-clay-primary-dark shadow-clay-pressed transition-all duration-200 ease-in-out hover:text-clay-primary disabled:opacity-50"
        disabled={isSettingDefault}
        onClick={(event) => {
          event.stopPropagation();
          onSetDefault();
        }}
      >
        {isSettingDefault ? t("common.updating") : t("wallet.setDefault")}
      </button>
    )}
  </Card>
  );
};
