import React from "react";
import { WalletArtwork } from "@/components/shared/WalletArtwork";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useI18n } from "@/i18n";
import { formatWalletBalance } from "@/lib/wallet-format";
import { CreateTransferInput, Transfer } from "@/types/transfer";
import { Wallet } from "@/types/wallet";

interface CreateConfirmationProps {
  isOpen: boolean;
  draft: CreateTransferInput | null;
  wallets: Wallet[];
  isSubmitting: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

export const CreateTransferConfirmationModal: React.FC<CreateConfirmationProps> = ({
  isOpen,
  draft,
  wallets,
  isSubmitting,
  onBack,
  onConfirm,
}) => {
  const { t, intlLocale, formatDate } = useI18n();
  const sourceWallet = wallets.find((wallet) => wallet.id === draft?.sourceWalletId);
  const destinationWallet = wallets.find((wallet) => wallet.id === draft?.destinationWalletId);

  if (!draft || !sourceWallet || !destinationWallet) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => undefined : onBack}
      title={t("transfer.confirmTitle")}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            className="px-4 text-sm"
            disabled={isSubmitting}
            onClick={onBack}
          >
            {t("transfer.backToEdit")}
          </Button>
          <Button
            type="button"
            className="px-4 text-sm"
            disabled={isSubmitting}
            onClick={onConfirm}
          >
            {isSubmitting ? t("transfer.transferring") : t("transfer.confirmAction")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 rounded-clay bg-clay-bg p-4 shadow-clay-pressed">
          <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
            <WalletArtwork icon={sourceWallet.icon} color={sourceWallet.color} size="sm" />
            <span className="w-full truncate text-sm font-bold text-clay-text">{sourceWallet.name}</span>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-warning/25 text-lg font-bold text-clay-text">
            →
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
            <WalletArtwork icon={destinationWallet.icon} color={destinationWallet.color} size="sm" />
            <span className="w-full truncate text-sm font-bold text-clay-text">{destinationWallet.name}</span>
          </div>
        </div>

        <div className="text-center">
          <p className="clay-caption">{t("transfer.amount")}</p>
          <p className="font-baloo text-2xl font-bold text-clay-primary">
            {formatWalletBalance(draft.amount, sourceWallet.currency, intlLocale)}
          </p>
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-clay bg-clay-primary/10 p-4 text-sm">
          <dt className="font-semibold text-clay-text-muted">{t("transfer.transferredAt")}</dt>
          <dd className="text-right font-bold text-clay-text">
            {formatDate(draft.transferredAt, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </dd>
          <dt className="font-semibold text-clay-text-muted">{t("transfer.note")}</dt>
          <dd className="break-words text-right font-bold text-clay-text">
            {draft.note || t("transfer.noNote")}
          </dd>
        </dl>

        <p className="rounded-clay bg-clay-warning/15 p-3 text-center text-xs font-semibold text-clay-text">
          {t("transfer.confirmBalanceNotice")}
        </p>
      </div>
    </Modal>
  );
};

interface DeleteConfirmationProps {
  isOpen: boolean;
  transfer: Transfer | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteTransferConfirmationModal: React.FC<DeleteConfirmationProps> = ({
  isOpen,
  transfer,
  isSubmitting,
  onClose,
  onConfirm,
}) => {
  const { t, intlLocale } = useI18n();

  if (!transfer) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => undefined : onClose}
      title={t("transfer.deleteTitle")}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            className="px-4 text-sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            className="border-clay-expense/30 bg-clay-expense px-4 text-sm hover:bg-clay-expense/90"
            disabled={isSubmitting}
            onClick={onConfirm}
          >
            {isSubmitting ? t("common.processing") : t("transfer.deleteConfirm")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 text-2xl font-bold text-clay-expense shadow-clay-pressed">
          !
        </div>
        <p className="font-semibold text-clay-text">{t("transfer.deleteDescription")}</p>
        <div className="w-full rounded-clay bg-clay-bg p-3 shadow-clay-pressed">
          <p className="text-sm font-bold text-clay-text">
            {transfer.sourceWallet.name} → {transfer.destinationWallet.name}
          </p>
          <p className="mt-1 font-baloo text-lg font-bold text-clay-expense">
            {formatWalletBalance(transfer.amount, transfer.sourceWallet.currency, intlLocale)}
          </p>
        </div>
      </div>
    </Modal>
  );
};
