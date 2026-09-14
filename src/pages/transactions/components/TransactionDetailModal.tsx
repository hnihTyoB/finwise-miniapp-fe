import React, { useEffect, useState, useRef } from "react";
import { useSnackbar } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/i18n";
import { formatWalletBalance } from "@/lib/wallet-format";
import { getCategoryDisplayName } from "@/lib/category-format";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { Transaction } from "@/types/transaction";
import { transactionService } from "@/services/transaction.service";
import { useDeleteReceipt, useUploadReceipt } from "@/hooks/use-transactions";
import { getErrorMessage } from "@/lib/error-message";

interface TransactionDetailModalProps {
  isOpen: boolean;
  transaction?: Transaction;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  isOpen,
  transaction,
  onClose,
  onEdit,
  onDelete,
}) => {
  const { t, intlLocale, formatDate } = useI18n();
  const { openSnackbar } = useSnackbar();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  // Receipt loading state
  const [receiptObjectURL, setReceiptObjectURL] = useState<string | null>(null);
  const [receiptType, setReceiptType] = useState<string | null>(null);
  const [isReceiptLoading, setIsReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState(false);
  const [hasReceipt, setHasReceipt] = useState(false);
  const [receiptRevision, setReceiptRevision] = useState(0);

  // Receipt mutations
  const uploadReceiptMutation = useUploadReceipt(transaction?.id || "");
  const deleteReceiptMutation = useDeleteReceipt(transaction?.id || "");

  useEffect(() => {
    if (isOpen) {
      setShowConfirmDelete(false);
      setHasReceipt(Boolean(transaction?.receiptUrl));
      setReceiptRevision(0);
    }
  }, [isOpen, transaction?.id]);

  useEffect(() => {
    if (!isOpen || !transaction || !hasReceipt) {
      setReceiptObjectURL(null);
      setReceiptType(null);
      setIsReceiptLoading(false);
      setReceiptError(false);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;
    setIsReceiptLoading(true);
    setReceiptError(false);

    transactionService
      .getReceiptBlob(transaction.id)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setReceiptObjectURL(objectUrl);
        setReceiptType(blob.type);
        setIsReceiptLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error("Failed to fetch receipt blob:", err);
        setReceiptError(true);
        setIsReceiptLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [transaction?.id, hasReceipt, isOpen, receiptRevision]);

  if (!transaction) return null;

  const handleUploadReceipt = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      openSnackbar({ type: "error", text: t("validation.receiptSizeLimit") });
      return;
    }

    uploadReceiptMutation.mutate(file, {
      onSuccess: () => {
        setHasReceipt(true);
        setReceiptRevision((revision) => revision + 1);
        openSnackbar({ type: "success", text: t("transaction.receiptUploadSuccess") });
      },
      onError: (error) => {
        openSnackbar({
          type: "error",
          text: getErrorMessage(error, t("transaction.receiptUploadFailed")),
        });
      },
    });
  };

  const handleDeleteReceipt = () => {
    deleteReceiptMutation.mutate(undefined, {
      onSuccess: () => {
        setHasReceipt(false);
        openSnackbar({ type: "success", text: t("transaction.receiptDeleteSuccess") });
      },
      onError: (error) => {
        openSnackbar({
          type: "error",
          text: getErrorMessage(error, t("transaction.receiptDeleteFailed")),
        });
      },
    });
  };

  const formattedDate = () => {
    try {
      return formatDate(`${transaction.date}T00:00:00Z`, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      });
    } catch {
      return "—";
    }
  };

  const isIncome = transaction.type === "INCOME";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("transaction.detail")}
      footer={
        showConfirmDelete ? (
          /* Confirm Deletion Mode */
          <div className="flex w-full flex-col gap-2">
            <p className="text-center font-nunito text-xs font-semibold text-clay-expense">
              {t("transaction.deleteDescription")}
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                className="px-4 text-sm"
                onClick={() => setShowConfirmDelete(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button variant="danger" className="px-4 text-sm" onClick={onDelete}>
                {t("transaction.deleteConfirm")}
              </Button>
            </div>
          </div>
        ) : (
          /* Normal Options Mode */
          <>
            <Button
              variant="danger"
              className="mr-auto px-4 text-sm"
              onClick={() => setShowConfirmDelete(true)}
            >
              {t("common.delete")}
            </Button>
            <Button variant="secondary" className="px-4 text-sm" onClick={onEdit}>
              {t("common.edit")}
            </Button>
            <Button variant="primary" className="px-4 text-sm" onClick={onClose}>
              {t("accessibility.closeModal")}
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-4">
        {/* Main Card Amount Display */}
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <CategoryArtwork
            icon={transaction.category.icon}
            color={transaction.category.color}
            size="lg"
            className="mb-3"
          />
          <h2 className="clay-title-h3 mt-1">
            {getCategoryDisplayName(transaction.category, t)}
          </h2>
          <p
            className={`font-baloo text-3xl font-bold mt-2 ${
              isIncome ? "text-clay-income" : "text-clay-expense"
            }`}
          >
            {isIncome ? "+" : "-"}
            {formatWalletBalance(transaction.amount, transaction.wallet.currency, intlLocale)}
          </p>
          <div className="mt-3 rounded-full bg-clay-bg px-4 py-1.5 border border-clay-highlight/20 shadow-clay-pressed">
            <span className="font-nunito text-xs font-bold text-clay-text-muted">
              {transaction.wallet.name} ({transaction.wallet.currency})
            </span>
          </div>
        </Card>

        {/* Transaction Metadata Grid */}
        <div className="grid grid-cols-1 gap-3 rounded-clay bg-clay-bg/50 p-4 border border-clay-highlight/20 shadow-clay-pressed">
          <div className="flex flex-col">
            <span className="font-nunito text-xs text-clay-text-muted font-semibold">
              {t("transaction.date")}
            </span>
            <span className="font-nunito text-sm font-bold text-clay-text mt-0.5">
              {formattedDate()}
            </span>
          </div>

          {transaction.location && (
            <div className="flex flex-col border-t border-clay-highlight/20 pt-2.5">
              <span className="font-nunito text-xs text-clay-text-muted font-semibold flex items-center gap-1">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="text-clay-primary"
                >
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {t("transaction.location")}
              </span>
              <span className="font-nunito text-sm font-bold text-clay-text mt-0.5">
                {transaction.location}
              </span>
            </div>
          )}

          {transaction.description && (
            <div className="flex flex-col border-t border-clay-highlight/20 pt-2.5">
              <span className="font-nunito text-xs text-clay-text-muted font-semibold">
                {t("transaction.description")}
              </span>
              <span className="font-nunito text-sm font-semibold text-clay-text bg-clay-surface/60 rounded-clay-sm p-2 shadow-clay-pressed mt-1.5 whitespace-pre-wrap">
                {transaction.description}
              </span>
            </div>
          )}
        </div>

        {/* Receipt Display Section */}
        <div className="flex flex-col gap-2 mt-1">
          <div className="flex items-center justify-between px-1">
            <span className="font-nunito text-sm font-semibold text-clay-text">
              {t("transaction.receipt")}
            </span>

            {/* Hidden File Picker */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={handleUploadReceipt}
              disabled={uploadReceiptMutation.isPending}
            />

            {hasReceipt && !isReceiptLoading && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="text-xs font-bold text-clay-primary hover:underline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadReceiptMutation.isPending}
                >
                  {t("transaction.changeReceipt")}
                </button>
                <span className="text-clay-text-muted/40">•</span>
                <button
                  type="button"
                  className="text-xs font-bold text-clay-expense hover:underline"
                  onClick={handleDeleteReceipt}
                  disabled={deleteReceiptMutation.isPending}
                >
                  {t("common.delete")}
                </button>
              </div>
            )}
          </div>

          {isReceiptLoading ? (
            /* Loading State */
            <div className="flex h-40 animate-pulse items-center justify-center rounded-clay bg-clay-bg border border-clay-highlight/30">
              <span className="font-nunito text-xs text-clay-text-muted">
                {t("common.loading")}
              </span>
            </div>
          ) : receiptError ? (
            /* Error Loading */
            <div className="flex h-36 flex-col items-center justify-center rounded-clay bg-clay-expense/10 border border-clay-expense/25 p-4 text-center">
              <span className="font-nunito text-sm font-bold text-clay-expense">
                {t("transaction.loadFailed")}
              </span>
              <button
                type="button"
                className="text-xs font-bold text-clay-primary mt-1 underline"
                onClick={() => {
                  setReceiptObjectURL(null);
                  setIsReceiptLoading(true);
                  transactionService
                    .getReceiptBlob(transaction.id)
                    .then((blob) => {
                      const url = URL.createObjectURL(blob);
                      setReceiptObjectURL(url);
                      setReceiptType(blob.type);
                      setIsReceiptLoading(false);
                      setReceiptError(false);
                    })
                    .catch(() => {
                      setReceiptError(true);
                      setIsReceiptLoading(false);
                    });
                }}
              >
                {t("common.retry")}
              </button>
            </div>
          ) : receiptObjectURL ? (
            /* Display Receipt */
            <div className="flex flex-col items-center justify-center overflow-hidden rounded-clay bg-clay-bg p-3 shadow-clay-pressed border border-clay-highlight/30">
              {receiptType?.startsWith("image/") ? (
                <img
                  src={receiptObjectURL}
                  alt={t("transaction.receipt")}
                  className="max-h-60 max-w-full rounded-clay-sm object-contain shadow-clay-raised border border-clay-highlight/20"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 py-4">
                  <svg
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="text-clay-primary"
                  >
                    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  <span className="font-nunito text-xs font-bold text-clay-text">
                    PDF Document Receipt
                  </span>
                  <button
                    type="button"
                    className="rounded-clay-sm bg-clay-primary text-white text-xs font-bold px-4 py-2 mt-2 shadow-clay-raised transition-all duration-200 hover:scale-105 active:scale-95"
                    onClick={() => window.open(receiptObjectURL || "", "_blank")}
                  >
                    Open PDF Document
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* No Receipt: Offer Upload */
            <button
              type="button"
              className="flex flex-col items-center justify-center rounded-clay border border-dashed border-clay-primary/20 bg-clay-bg/30 py-6 text-center hover:bg-clay-primary/5 transition-all duration-200 shadow-clay-pressed"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadReceiptMutation.isPending}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="text-clay-primary/60 mb-1"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span className="font-nunito text-xs font-bold text-clay-text">
                {t("transaction.uploadReceipt")}
              </span>
              <span className="clay-caption mt-0.5 text-clay-text-muted">
                {t("transaction.receiptSizeHint")}
              </span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
