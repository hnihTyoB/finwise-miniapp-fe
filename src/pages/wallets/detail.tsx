import React, { useState } from "react";
import { Header, Page, useLocation, useNavigate, useParams, useSnackbar } from "zmp-ui";
import { WalletArtwork } from "@/components/shared/WalletArtwork";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { IconGradients } from "@/components/ui/icons";
import {
  useArchiveWallet,
  useRestoreWallet,
  useSetDefaultWallet,
  useUpdateWallet,
  useWallet,
} from "@/hooks/use-wallets";
import { getErrorMessage } from "@/lib/error-message";
import { isFromReports } from "@/lib/navigation-state";
import { formatWalletBalance } from "@/lib/wallet-format";
import { WalletInput } from "@/types/wallet";
import { WalletFormModal } from "./components/WalletFormModal";
import { WalletSkeleton } from "./components/WalletSkeleton";
import { useI18n } from "@/i18n";

const WalletDetailPage: React.FC = () => {
  const params = useParams<{ id: string }>();
  const walletId = params.id || "";
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const { formatDate, intlLocale, t } = useI18n();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const walletQuery = useWallet(walletId);
  const updateMutation = useUpdateWallet(walletId);
  const setDefaultMutation = useSetDefaultWallet();
  const archiveMutation = useArchiveWallet();
  const restoreMutation = useRestoreWallet();
  const wallet = walletQuery.data?.data;

  const showError = (error: unknown, fallback: string) => {
    openSnackbar({ type: "error", text: getErrorMessage(error, fallback) });
  };

  const handleUpdate = (input: WalletInput) => {
    const { isDefault: _isDefault, ...updateInput } = input;
    updateMutation.mutate(updateInput, {
      onSuccess: () => {
        setIsEditOpen(false);
        openSnackbar({ type: "success", text: t("wallet.updateSuccess") });
      },
      onError: (error) => showError(error, t("wallet.updateFailed")),
    });
  };

  const handleSetDefault = () => {
    setDefaultMutation.mutate(walletId, {
      onSuccess: () => openSnackbar({ type: "success", text: t("wallet.defaultSet") }),
      onError: (error) => showError(error, t("wallet.defaultFailed")),
    });
  };

  const handleArchive = () => {
    archiveMutation.mutate(walletId, {
      onSuccess: () => {
        setIsArchiveOpen(false);
        openSnackbar({ type: "success", text: t("wallet.archiveSuccess") });
      },
      onError: (error) => showError(error, t("wallet.archiveFailed")),
    });
  };

  const handleRestore = () => {
    restoreMutation.mutate(walletId, {
      onSuccess: () => openSnackbar({ type: "success", text: t("wallet.restoreSuccess") }),
      onError: (error) => showError(error, t("wallet.restoreFailed")),
    });
  };

  return (
    <Page className="page">
      <Header title={t("wallet.detailHeader")} showBackIcon onBackClick={() => isFromReports(location.state) ? navigate(-1) : navigate("/wallets")} />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        {walletQuery.isLoading && <><WalletSkeleton /><WalletSkeleton /></>}

        {walletQuery.isError && (
          <Card className="flex flex-col items-center gap-3 py-9 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">!</div>
            <div>
              <h1 className="clay-title-h3">{t("wallet.detailLoadFailed")}</h1>
              <p className="clay-caption mt-1">{getErrorMessage(walletQuery.error, t("wallet.missing"))}</p>
            </div>
            <div className="flex gap-3">
              <Button variant="ghost" className="text-sm" onClick={() => navigate("/wallets")}>{t("wallet.listButton")}</Button>
              <Button variant="secondary" className="text-sm" onClick={() => walletQuery.refetch()}>{t("common.retry")}</Button>
            </div>
          </Card>
        )}

        {wallet && (
          <>
            <Card className={`relative overflow-hidden p-6 ${wallet.isArchived ? "bg-clay-text-muted/10" : ""}`}>
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-10" style={{ backgroundColor: wallet.color || "#8B7CF6" }} />
              <div className="relative flex flex-col items-center text-center">
                <WalletArtwork icon={wallet.icon} color={wallet.color} size="lg" archived={wallet.isArchived} />
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <h1 className="clay-title-h2">{wallet.name}</h1>
                  {wallet.isDefault && <Badge type="primary">{t("wallet.defaultWallet")}</Badge>}
                  {wallet.isArchived && <Badge type="warning">{t("common.archived")}</Badge>}
                </div>
                <p className={`mt-2 font-baloo text-3xl font-bold ${Number(wallet.balance) < 0 ? "text-clay-expense" : "text-clay-primary-dark"}`}>
                  {formatWalletBalance(wallet.balance, wallet.currency, intlLocale)}
                </p>
                <p className="mt-1 font-nunito text-xs font-bold uppercase tracking-wider text-clay-text-muted">{wallet.currency}</p>
                {wallet.description && <p className="clay-body mt-4 max-w-sm text-sm">{wallet.description}</p>}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="clay-title-h3 mb-4">{t("wallet.info")}</h2>
              <dl className="divide-y divide-clay-text-muted/10">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="clay-caption">{t("wallet.status")}</dt>
                  <dd className="font-nunito text-sm font-bold text-clay-text">{wallet.isArchived ? t("common.archived") : t("common.active")}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="clay-caption">{t("wallet.createdAt")}</dt>
                  <dd className="text-right font-nunito text-sm font-semibold text-clay-text">{formatDate(wallet.createdAt, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="clay-caption">{t("wallet.updatedAt")}</dt>
                  <dd className="text-right font-nunito text-sm font-semibold text-clay-text">{formatDate(wallet.updatedAt, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</dd>
                </div>
              </dl>
            </Card>

            <Card className="flex flex-col gap-3 p-5">
              <h2 className="clay-title-h3">{t("wallet.management")}</h2>
              {!wallet.isArchived && (
                <>
                  <Button fullWidth onClick={() => setIsEditOpen(true)}>{t("wallet.edit")}</Button>
                  {!wallet.isDefault && (
                    <Button variant="secondary" fullWidth disabled={setDefaultMutation.isPending} onClick={handleSetDefault}>
                      {setDefaultMutation.isPending ? t("common.updating") : t("wallet.setDefault")}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    fullWidth
                    disabled={wallet.isDefault}
                    onClick={() => setIsArchiveOpen(true)}
                    className="text-clay-expense"
                  >
                    {t("wallet.archive")}
                  </Button>
                  {wallet.isDefault && (
                    <p className="clay-caption text-center">{t("wallet.archiveDefaultHint")}</p>
                  )}
                </>
              )}
              {wallet.isArchived && (
                <>
                  <Button fullWidth disabled={restoreMutation.isPending} onClick={handleRestore}>
                    {restoreMutation.isPending ? t("wallet.restoring") : t("wallet.restore")}
                  </Button>
                  <p className="clay-caption text-center">{t("wallet.restoreHint")}</p>
                </>
              )}
            </Card>
          </>
        )}
      </main>

      {wallet && (
        <WalletFormModal
          isOpen={isEditOpen}
          wallet={wallet}
          isSubmitting={updateMutation.isPending}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleUpdate}
        />
      )}

      <Modal
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
        title={t("wallet.archiveTitle")}
        footer={(
          <>
            <Button variant="ghost" className="text-sm" disabled={archiveMutation.isPending} onClick={() => setIsArchiveOpen(false)}>{t("common.cancel")}</Button>
            <Button className="bg-clay-expense text-sm" disabled={archiveMutation.isPending} onClick={handleArchive}>
              {archiveMutation.isPending ? t("wallet.archiving") : t("wallet.archiveConfirm")}
            </Button>
          </>
        )}
      >
        <p className="clay-body text-sm">{t("wallet.archiveDescription")}</p>
      </Modal>
    </Page>
  );
};

export default WalletDetailPage;
