import React from "react";
import { Header, Page, useSnackbar } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useConvertToReminder, useDiscoveredSubscriptions } from "@/hooks/use-subscriptions";
import { useI18n } from "@/i18n";
import { DiscoveredSubscription } from "@/types/subscription";
import { businessWallTimeToIso } from "@/lib/business-time";
import { SubscriptionCard } from "./components/SubscriptionCard";
import { SubscriptionSkeleton } from "./components/SubscriptionSkeleton";
import { useWallets } from "@/hooks/use-wallets";
import { useConvertSubscriptionToRecurring } from "@/hooks/use-recurring-transactions";

const SubscriptionsPage: React.FC = () => {
  const { t } = useI18n();
  const { openSnackbar } = useSnackbar();

  const discoveryQuery = useDiscoveredSubscriptions();
  const convertMutation = useConvertToReminder();
  const recurringMutation = useConvertSubscriptionToRecurring();
  const walletsQuery = useWallets({ includeArchived: false, sortBy: "name", order: "asc", page: 1, limit: 100 });
  const [recurringCandidate, setRecurringCandidate] = React.useState<DiscoveredSubscription | null>(null);
  const [walletId, setWalletId] = React.useState("");

  const [reminderCandidate, setReminderCandidate] = React.useState<DiscoveredSubscription | null>(null);
  const [remindDaysBefore, setRemindDaysBefore] = React.useState("2");
  const [renewalDate, setRenewalDate] = React.useState("");

  const items = discoveryQuery.data?.data.items || [];
  const isLoading = discoveryQuery.isLoading;

  const handleOpenReminderModal = (sub: DiscoveredSubscription) => {
    setReminderCandidate(sub);
    setRenewalDate(sub.nextExpectedAt);
    const defaultDays = sub.frequency === "MONTHLY" ? "2" : sub.frequency === "YEARLY" ? "7" : "0";
    setRemindDaysBefore(defaultDays);
  };

  const handleConfirmReminder = async () => {
    if (!reminderCandidate) return;
    try {
      const remindDate = businessWallTimeToIso(`${renewalDate || reminderCandidate.nextExpectedAt}T09:00`);
      await convertMutation.mutateAsync({
        merchantName: reminderCandidate.merchantName,
        amount: reminderCandidate.latestAmount,
        currency: reminderCandidate.currency,
        frequency: reminderCandidate.frequency,
        remindAt: remindDate,
        remindDaysBefore: parseInt(remindDaysBefore, 10),
        categoryId: reminderCandidate.categoryId,
      });

      openSnackbar({
        type: "success",
        text: t("subscriptions.convertSuccess", { name: reminderCandidate.merchantName }),
      });
      setReminderCandidate(null);
    } catch {
      openSnackbar({
        type: "error",
        text: t("common.error"),
      });
    }
  };

  React.useEffect(() => {
    if (!recurringCandidate || walletId) return;
    const wallets = walletsQuery.data?.data || [];
    const preferred = wallets.find((wallet) => wallet.isDefault) || wallets[0];
    if (preferred) setWalletId(preferred.id);
  }, [recurringCandidate, walletId, walletsQuery.data?.data]);

  const handleRecurringConvert = async () => {
    if (!recurringCandidate) return;
    if (!walletId) {
      openSnackbar({ type: "error", text: t("recurringTransactions.subscription.walletRequired") });
      return;
    }
    try {
      await recurringMutation.mutateAsync({
        merchantName: recurringCandidate.merchantName,
        walletId,
        categoryId: recurringCandidate.categoryId,
        amount: recurringCandidate.latestAmount,
        frequency: recurringCandidate.frequency,
        nextExpectedAt: recurringCandidate.nextExpectedAt,
      });
      openSnackbar({ type: "success", text: t("recurringTransactions.subscription.success", { name: recurringCandidate.merchantName }) });
      setRecurringCandidate(null);
      setWalletId("");
    } catch {
      openSnackbar({ type: "error", text: t("common.error") });
    }
  };

  return (
    <Page className="page min-h-screen pb-12 bg-clay-bg">
      <Header title={t("subscriptions.pageTitle")} showBackIcon={true} />

      <div className="p-4 space-y-5 max-w-md mx-auto">
        {/* Banner */}
        <Card className="p-4 space-y-1 bg-clay-surface border border-clay-primary/30 shadow-clay-raised">
          <h3 className="font-bold text-sm text-clay-primary font-baloo">
            {t("subscriptions.bannerTitle")}
          </h3>
          <p className="text-xs text-clay-text-muted leading-relaxed font-medium">
            {t("subscriptions.bannerDesc")}
          </p>
        </Card>

        {/* Subscriptions List */}
        <div className="space-y-3">
          <h3 className="clay-title-h3 text-clay-text text-sm font-baloo">
            {t("subscriptions.discoveredTitle")} ({items.length})
          </h3>

          {isLoading && <SubscriptionSkeleton />}

          {!isLoading && discoveryQuery.isError && (
            <Card className="space-y-3 border border-clay-expense/30 bg-clay-expense-soft p-5 text-center">
              <p className="text-xs font-bold text-clay-expense">{t("subscriptions.fetchError")}</p>
              <button
                type="button"
                onClick={() => void discoveryQuery.refetch()}
                className="rounded-clay-sm bg-clay-surface px-4 py-2 font-baloo text-sm font-bold text-clay-text shadow-clay-raised transition-all duration-200 ease-in-out active:translate-y-[2px] active:shadow-clay-pressed"
              >
                {t("common.retry")}
              </button>
            </Card>
          )}

          {!isLoading && !discoveryQuery.isError && items.length === 0 && (
            <Card className="text-center py-6 text-clay-text-muted space-y-1 p-5">
              <p className="text-sm font-bold text-clay-text">{t("subscriptions.noSubscriptionsTitle")}</p>
              <p className="text-xs">{t("subscriptions.noSubscriptionsDesc")}</p>
            </Card>
          )}

          {!isLoading && !discoveryQuery.isError && items.length > 0 && (
            <div className="space-y-3">
              {items.map((item) => (
                <SubscriptionCard
                  key={`${item.merchantName}-${item.categoryId}-${item.frequency}`}
                  item={item}
                  onConvertToReminder={handleOpenReminderModal}
                  onConvertToRecurring={(candidate) => { setWalletId(""); setRecurringCandidate(candidate); }}
                  isConverting={convertMutation.isPending && convertMutation.variables?.merchantName === item.merchantName}
                  isCreatingRecurring={recurringMutation.isPending && recurringCandidate?.merchantName === item.merchantName}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reminder Conversion Modal */}
      <Modal
        isOpen={Boolean(reminderCandidate)}
        onClose={() => setReminderCandidate(null)}
        title={t("subscriptions.reminderModalTitle", { name: reminderCandidate?.merchantName || "" })}
        footer={
          <>
            <Button
              variant="ghost"
              className="text-sm"
              disabled={convertMutation.isPending}
              onClick={() => setReminderCandidate(null)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              className="text-sm"
              disabled={convertMutation.isPending || !renewalDate}
              onClick={() => void handleConfirmReminder()}
            >
              {convertMutation.isPending ? t("common.processing") : t("subscriptions.reminderModalConfirm")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-clay-text-muted">
            {t("subscriptions.reminderModalDesc")}
          </p>

          <Input
            type="date"
            label={t("subscriptions.renewalDateLabel")}
            value={renewalDate}
            onChange={(e) => setRenewalDate(e.target.value)}
            disabled={convertMutation.isPending}
          />

          <Select
            label={t("subscriptions.remindDaysBeforeLabel")}
            value={remindDaysBefore}
            onChange={(e) => setRemindDaysBefore(e.target.value)}
            disabled={convertMutation.isPending}
            options={[
              { value: "0", label: t("subscriptions.remindDaysBefore_0") },
              { value: "1", label: t("subscriptions.remindDaysBefore_1") },
              { value: "2", label: t("subscriptions.remindDaysBefore_2") },
              { value: "3", label: t("subscriptions.remindDaysBefore_3") },
              { value: "5", label: t("subscriptions.remindDaysBefore_5") },
              { value: "7", label: t("subscriptions.remindDaysBefore_7") },
              { value: "14", label: t("subscriptions.remindDaysBefore_14") },
            ]}
          />
        </div>
      </Modal>

      {/* Recurring Transaction Modal */}
      <Modal
        isOpen={Boolean(recurringCandidate)}
        onClose={() => { setRecurringCandidate(null); setWalletId(""); }}
        title={t("recurringTransactions.subscription.title", { name: recurringCandidate?.merchantName || "" })}
        footer={<>
          <Button variant="ghost" className="text-sm" disabled={recurringMutation.isPending} onClick={() => { setRecurringCandidate(null); setWalletId(""); }}>{t("common.cancel")}</Button>
          <Button className="text-sm" disabled={recurringMutation.isPending || !walletId} onClick={() => void handleRecurringConvert()}>{recurringMutation.isPending ? t("common.processing") : t("recurringTransactions.subscription.confirm")}</Button>
        </>}
      >
        <div className="space-y-4">
          <p className="text-sm text-clay-text-muted">{t("recurringTransactions.subscription.description")}</p>
          <Select
            label={t("recurringTransactions.subscription.wallet")}
            value={walletId}
            onChange={(event) => setWalletId(event.target.value)}
            disabled={walletsQuery.isLoading || recurringMutation.isPending}
            options={[
              { value: "", label: t("recurringTransactions.form.selectWallet") },
              ...(walletsQuery.data?.data || []).filter((wallet) => !wallet.isArchived).map((wallet) => ({ value: wallet.id, label: `${wallet.name} (${wallet.currency})` })),
            ]}
          />
        </div>
      </Modal>
    </Page>
  );
};

export default SubscriptionsPage;

