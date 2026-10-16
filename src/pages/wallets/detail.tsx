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

import { Tabs } from "@/components/ui/Tabs";
import { SharedWalletBadge } from "@/components/shared-wallets/SharedWalletBadge";
import { WalletMembersTab } from "@/components/shared-wallets/WalletMembersTab";
import { SharedWalletAnalyticsCard } from "@/components/shared-wallets/SharedWalletAnalyticsCard";
import { InviteMemberModal } from "@/components/shared-wallets/InviteMemberModal";
import { UsersIcon, UserPlusIcon, QrCodeIcon } from "@/components/ui/icons";

const WalletDetailPage: React.FC = () => {
  const params = useParams<{ id: string }>();
  const walletId = params.id || "";
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const { formatDate, intlLocale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<string>("info");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const walletQuery = useWallet(walletId);
  const updateMutation = useUpdateWallet(walletId);
  const setDefaultMutation = useSetDefaultWallet();
  const archiveMutation = useArchiveWallet();
  const restoreMutation = useRestoreWallet();
  const wallet = walletQuery.data?.data;
  const isOwner = wallet?.myRole === "OWNER" || !wallet?.myRole;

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

  const tabs = [
    { key: "info", label: t("sharedWallet.tabs.info") },
    { key: "members", label: t("sharedWallet.tabs.members") },
    { key: "analytics", label: t("sharedWallet.tabs.analytics") },
  ];

  return (
    <Page className="page">
      <Header title={t("wallet.detailHeader")} showBackIcon onBackClick={() => isFromReports(location.state) ? navigate(-1) : navigate("/wallets")} />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-4 pb-12">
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
            {/* Wallet Header Card */}
            <Card className={`relative overflow-hidden p-6 ${wallet.isArchived ? "bg-clay-text-muted/10" : ""}`}>
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-10" style={{ backgroundColor: wallet.color || "#8B7CF6" }} />
              <div className="relative flex flex-col items-center text-center">
                <WalletArtwork icon={wallet.icon} color={wallet.color} size="lg" archived={wallet.isArchived} />
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <h1 className="clay-title-h2">{wallet.name}</h1>
                  {wallet.isDefault && <Badge type="primary">{t("wallet.defaultWallet")}</Badge>}
                  {wallet.isShared && <SharedWalletBadge role={wallet.myRole} />}
                  {wallet.isArchived && <Badge type="warning">{t("common.archived")}</Badge>}
                </div>
                <p className={`mt-2 font-baloo text-3xl font-bold ${Number(wallet.balance) < 0 ? "text-clay-expense" : "text-clay-primary-dark"}`}>
                  {formatWalletBalance(wallet.balance, wallet.currency, intlLocale)}
                </p>
                <p className="mt-1 font-nunito text-xs font-bold uppercase tracking-wider text-clay-text-muted">{wallet.currency}</p>
                {wallet.description && <p className="clay-body mt-4 max-w-sm text-sm">{wallet.description}</p>}

                {isOwner && !wallet.isArchived && (
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <Button
                      variant="primary"
                      onClick={() => setIsInviteOpen(true)}
                      className="gap-2 text-xs sm:text-sm !py-2 !px-4 shadow-clay-raised"
                    >
                      <QrCodeIcon size={18} />
                      <span>{t("sharedWallet.membersTab.createInviteBtn")}</span>
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            {/* Navigation Tabs */}
            <Tabs
              tabs={tabs}
              activeTab={activeTab}
              onChange={setActiveTab}
            />

            {/* Tab: Thông tin */}
            {activeTab === "info" && (
              <>
                {/* Invite Promo Card for unshared wallets if user is Owner */}
                {!wallet.isShared && isOwner && (
                  <Card className="flex items-center justify-between gap-3 !p-4 bg-clay-primary/10 border border-clay-primary/30 shadow-clay-raised">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-clay-sm bg-clay-primary text-clay-on-primary">
                        <UsersIcon size={22} />
                      </div>
                      <div>
                        <h4 className="font-baloo font-bold text-clay-text text-sm">
                          {t("sharedWallet.promo.title")}
                        </h4>
                        <p className="text-xs text-clay-text-muted">
                          {t("sharedWallet.promo.subtitle")}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="primary"
                      onClick={() => setIsInviteOpen(true)}
                      className="whitespace-nowrap !py-2 !px-3 text-xs flex items-center gap-1.5"
                    >
                      <QrCodeIcon size={16} />
                      <span>{t("sharedWallet.promo.createQrBtn")}</span>
                    </Button>
                  </Card>
                )}

                <Card className="p-5">
                  <h2 className="clay-title-h3 mb-4">{t("wallet.info")}</h2>
                  <dl className="divide-y divide-clay-text-muted/10">
                    <div className="flex justify-between gap-4 py-3">
                      <dt className="clay-caption">{t("sharedWallet.type.label")}</dt>
                      <dd className="font-nunito text-sm font-bold text-clay-text">
                        {wallet.isShared ? t("sharedWallet.type.shared") : t("sharedWallet.type.personal")}
                      </dd>
                    </div>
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

                {isOwner && (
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
                )}
              </>
            )}

            {/* Tab: Thành viên */}
            {activeTab === "members" && (
              <WalletMembersTab
                walletId={walletId}
                walletName={wallet.name}
                myRole={wallet.myRole}
                currency={wallet.currency}
                onWalletLeft={() => navigate("/wallets")}
              />
            )}

            {/* Tab: Báo cáo quỹ */}
            {activeTab === "analytics" && (
              <SharedWalletAnalyticsCard
                walletId={walletId}
                currency={wallet.currency}
              />
            )}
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

      {/* Modal mời thành viên & hiển thị mã QR */}
      {wallet && (
        <InviteMemberModal
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
          walletId={walletId}
          walletName={wallet.name}
        />
      )}
    </Page>
  );
};

export default WalletDetailPage;
