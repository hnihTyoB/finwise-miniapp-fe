import React, { useEffect, useRef, useState } from "react";
import { Header, Page, useLocation, useSnackbar } from "zmp-ui";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import {
  useConvertSubscriptionToRecurring,
  useCreateRecurringTransaction,
  useDeleteRecurringTransaction,
  usePauseRecurringTransaction,
  useRecurringTransaction,
  useRecurringTransactions,
  useResumeRecurringTransaction,
  useUpdateRecurringTransaction,
} from "@/hooks/use-recurring-transactions";
import { useDiscoveredSubscriptions } from "@/hooks/use-subscriptions";
import { useWallets } from "@/hooks/use-wallets";
import { useI18n } from "@/i18n";
import { formatBusinessDate } from "@/lib/business-time";
import { getCategoryDisplayName } from "@/lib/category-format";
import { normalizeAmountInput } from "@/lib/money-input";
import { getScheduleId } from "@/lib/navigation-state";
import {
  RecurringTransactionInput,
  RecurringTransactionSchedule,
} from "@/types/recurring-transaction";
import { DiscoveredSubscription } from "@/types/subscription";
import { RecurringTransactionDetailsModal } from "./components/RecurringTransactionDetailsModal";
import { RecurringTransactionFormModal } from "./components/RecurringTransactionFormModal";

const RecurringTransactionsPage: React.FC = () => {
  const location = useLocation();
  const { t, formatCurrency, intlLocale } = useI18n();
  const { openSnackbar } = useSnackbar();

  const query = useRecurringTransactions({ page: 1, limit: 100 });
  const discoveryQuery = useDiscoveredSubscriptions();
  const walletsQuery = useWallets({ includeArchived: false, sortBy: "name", order: "asc", page: 1, limit: 100 });

  const createMutation = useCreateRecurringTransaction();
  const updateMutation = useUpdateRecurringTransaction();
  const pauseMutation = usePauseRecurringTransaction();
  const resumeMutation = useResumeRecurringTransaction();
  const deleteMutation = useDeleteRecurringTransaction();
  const recurringConvertMutation = useConvertSubscriptionToRecurring();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransactionSchedule | undefined>();
  const [details, setDetails] = useState<RecurringTransactionSchedule | null>(null);
  const [deleting, setDeleting] = useState<RecurringTransactionSchedule | null>(null);

  const [recurringCandidate, setRecurringCandidate] = useState<DiscoveredSubscription | null>(null);
  const [candidateWalletId, setCandidateWalletId] = useState("");

  const schedules = query.data?.data || [];
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const stateScheduleId = getScheduleId(location.state);
  const searchParams = new URLSearchParams(
    location.search || (typeof window !== "undefined" ? window.location.search : "")
  );
  const urlScheduleId = searchParams.get("id");
  const targetScheduleId = stateScheduleId || urlScheduleId || undefined;

  const openedScheduleRef = useRef<string>();

  // Fetch individual schedule if targetScheduleId is specified but not in current list
  const shouldFetchSingle = Boolean(
    targetScheduleId &&
    !query.isLoading &&
    !schedules.some((s) => s.id === targetScheduleId)
  );
  const singleScheduleQuery = useRecurringTransaction(targetScheduleId || "", shouldFetchSingle);

  // Auto-open details modal when targetScheduleId matches a schedule in the list
  useEffect(() => {
    if (!targetScheduleId || openedScheduleRef.current === targetScheduleId) return;

    const found = schedules.find((s) => s.id === targetScheduleId);
    if (found) {
      openedScheduleRef.current = targetScheduleId;
      setDetails(found);
    }
  }, [schedules, targetScheduleId]);

  // Auto-open details modal if loaded via singleScheduleQuery
  useEffect(() => {
    if (!targetScheduleId || openedScheduleRef.current === targetScheduleId) return;

    const schedule = singleScheduleQuery.data?.data;
    if (schedule && schedule.id === targetScheduleId) {
      openedScheduleRef.current = targetScheduleId;
      setDetails(schedule);
    }
  }, [singleScheduleQuery.data?.data, targetScheduleId]);

  const formatDate = (value: string) => formatBusinessDate(value, intlLocale, {
    day: "2-digit", month: "2-digit", year: "numeric",
  });

  const notifyError = () => openSnackbar({ type: "error", text: t("recurringTransactions.actionError") });

  // Filter out candidates that are already in active schedules
  const discoveredCandidates = (discoveryQuery.data?.data.items || []).filter(
    (item) => !item.isLinkedToSchedule && !schedules.some((s) => s.description?.toLowerCase() === item.merchantName.toLowerCase()),
  );

  React.useEffect(() => {
    if (!recurringCandidate || candidateWalletId) return;
    const wallets = walletsQuery.data?.data || [];
    const preferred = wallets.find((wallet) => wallet.isDefault) || wallets[0];
    if (preferred) setCandidateWalletId(preferred.id);
  }, [recurringCandidate, candidateWalletId, walletsQuery.data?.data]);

  const submit = async (input: RecurringTransactionInput) => {
    try {
      if (editing) await updateMutation.mutateAsync({ id: editing.id, input });
      else await createMutation.mutateAsync(input);
      setFormOpen(false);
      setEditing(undefined);
      openSnackbar({ type: "success", text: t("recurringTransactions.saveSuccess") });
    } catch { notifyError(); }
  };

  const handleConvertCandidate = async () => {
    if (!recurringCandidate) return;
    if (!candidateWalletId) {
      openSnackbar({ type: "error", text: t("recurringTransactions.subscription.walletRequired") });
      return;
    }
    const targetWallet = (walletsQuery.data?.data || []).find((w) => w.id === candidateWalletId);
    const targetCurrency = targetWallet?.currency || recurringCandidate.currency || "VND";
    const amountToSend = normalizeAmountInput(recurringCandidate.latestAmount, targetCurrency);
    try {
      await recurringConvertMutation.mutateAsync({
        merchantName: recurringCandidate.merchantName,
        walletId: candidateWalletId,
        categoryId: recurringCandidate.categoryId,
        amount: amountToSend,
        frequency: recurringCandidate.frequency,
        nextExpectedAt: recurringCandidate.nextExpectedAt,
      });
      openSnackbar({
        type: "success",
        text: t("recurringTransactions.subscription.success", { name: recurringCandidate.merchantName }),
      });
      setRecurringCandidate(null);
      setCandidateWalletId("");
    } catch {
      notifyError();
    }
  };

  const toggle = async (schedule: RecurringTransactionSchedule) => {
    try {
      if (schedule.isActive) await pauseMutation.mutateAsync(schedule.id);
      else await resumeMutation.mutateAsync(schedule.id);
    } catch { notifyError(); }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await deleteMutation.mutateAsync(deleting.id);
      setDeleting(null);
      openSnackbar({ type: "success", text: t("recurringTransactions.deleteSuccess") });
    } catch { notifyError(); }
  };

  return (
    <Page className="page">
      <Header title={t("recurringTransactions.pageTitle")} showBackIcon />
      <div className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-16">
        <Card className="space-y-3 border border-clay-primary/30 p-5">
          <div>
            <h2 className="font-baloo text-base font-bold text-clay-primary">{t("recurringTransactions.bannerTitle")}</h2>
            <p className="mt-1 text-xs font-medium leading-relaxed text-clay-text-muted">{t("recurringTransactions.bannerDesc")}</p>
          </div>
          <Button fullWidth className="text-sm" onClick={() => { setEditing(undefined); setFormOpen(true); }}>{t("recurringTransactions.createButton")}</Button>
        </Card>

        {/* Discovered Subscriptions / Recurring Candidates Section */}
        {discoveredCandidates.length > 0 ? (
          <div className="space-y-3">
            <div className="px-1">
              <h3 className="font-baloo text-sm font-bold text-clay-primary flex items-center gap-1.5">
                <span>💡</span> {t("recurringTransactions.subscription.discoveredTitle")} ({discoveredCandidates.length})
              </h3>
              <p className="text-[11px] text-clay-text-muted font-medium mt-0.5">
                {t("recurringTransactions.subscription.discoveredDesc")}
              </p>
            </div>

            <div className="space-y-2.5">
              {discoveredCandidates.map((candidate) => {
                const amount = parseFloat(candidate.latestAmount);
                return (
                  <Card
                    key={`${candidate.merchantName}-${candidate.categoryId}-${candidate.frequency}`}
                    className="p-3.5 space-y-2.5 border border-clay-primary/20 shadow-clay-raised"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-baloo font-bold text-sm text-clay-text">{candidate.merchantName}</h4>
                          <Badge type="primary" className="text-[10px] px-2 py-0.5">
                            {t(`subscriptions.freq_${candidate.frequency}`)}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-clay-text-muted mt-0.5 font-medium">
                          {getCategoryDisplayName({ name: candidate.categoryName }, t)} • {candidate.occurrenceCount} {t("subscriptions.occurrences")}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-baloo font-bold text-sm text-clay-primary">
                          {formatCurrency(amount, candidate.currency || "VND")}
                        </p>
                        <span className="text-[10px] text-clay-text-muted block font-medium">
                          {t("recurringTransactions.subscription.discoveredConfidence")}: {(candidate.confidenceScore * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    {candidate.isPriceDrift && (
                      <div className="bg-clay-warning-soft border border-clay-warning/40 px-2.5 py-1 rounded-clay-sm flex items-center justify-between text-[11px] shadow-clay-pressed">
                        <span className="text-clay-text font-bold">
                          ⚠️ {t("recurringTransactions.subscription.priceHikeAlert")}
                        </span>
                        <span className="font-bold text-clay-warning">
                          +{candidate.priceDriftPercentage?.toFixed(1)}%
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-clay-border/30 text-xs">
                      <span className="text-clay-text-muted font-medium text-[11px]">
                        {t("recurringTransactions.subscription.discoveredNext")}: {" "}
                        <b className="text-clay-text">
                          {formatDate(candidate.nextExpectedAt)}
                        </b>
                      </span>
                      <Button
                        variant="primary"
                        className="text-xs py-1 px-3"
                        disabled={recurringConvertMutation.isPending && recurringCandidate?.merchantName === candidate.merchantName}
                        onClick={() => {
                          setCandidateWalletId("");
                          setRecurringCandidate(candidate);
                        }}
                      >
                        {recurringConvertMutation.isPending && recurringCandidate?.merchantName === candidate.merchantName
                          ? t("common.processing")
                          : t("recurringTransactions.subscription.button")}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        ) : (
          <Card className="p-4 border border-dashed border-clay-border/80 bg-clay-surface/60 space-y-1.5 shadow-clay-flat">
            <div className="flex items-center gap-2 text-clay-primary">
              <span className="text-sm">💡</span>
              <h3 className="font-baloo text-xs font-bold uppercase tracking-wider">
                {t("recurringTransactions.subscription.discoveredTitle")}
              </h3>
            </div>
            <p className="text-xs text-clay-text-muted leading-relaxed font-medium">
              {t("recurringTransactions.subscription.emptyDiscoveredDesc")}
            </p>
          </Card>
        )}

        {/* Existing Schedules Header */}
        <div className="space-y-3">
          <h3 className="font-baloo text-sm font-bold text-clay-text px-1">
            {t("recurringTransactions.detailsTitle")} ({schedules.length})
          </h3>

          {query.isLoading && <div className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-40 animate-pulse rounded-clay-lg bg-clay-surface shadow-clay-raised" />)}</div>}
          {query.isError && <Card className="space-y-3 p-5 text-center"><p className="text-sm font-bold text-clay-expense">{t("recurringTransactions.fetchError")}</p><Button variant="secondary" className="text-sm" onClick={() => void query.refetch()}>{t("common.retry")}</Button></Card>}
          {!query.isLoading && !query.isError && schedules.length === 0 && <Card className="p-6 text-center"><p className="font-baloo font-bold text-clay-text">{t("recurringTransactions.emptyTitle")}</p><p className="mt-1 text-xs text-clay-text-muted">{t("recurringTransactions.emptyDesc")}</p></Card>}

          {!query.isLoading && !query.isError && schedules.length > 0 && (
            <div className="space-y-3">
              {schedules.map((schedule) => (
                <Card key={schedule.id} className="space-y-4 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-baloo text-base font-bold text-clay-text">{schedule.description || getCategoryDisplayName(schedule.category, t)}</h3>
                        <Badge type={schedule.isActive ? "income" : "info"}>{schedule.isActive ? t("recurringTransactions.active") : t("recurringTransactions.paused")}</Badge>
                        {schedule.remindDaysBefore !== null && schedule.remindDaysBefore !== undefined ? (
                          <Badge type="warning" className="text-[10px] px-2 py-0.5 font-semibold">
                            🔔 {schedule.remindDaysBefore === 0
                              ? t("recurringTransactions.reminderBadgeSameDay")
                              : t("recurringTransactions.reminderBadge", { days: schedule.remindDaysBefore })}
                          </Badge>
                        ) : (
                          <Badge type="info" className="text-[10px] px-2 py-0.5 font-medium opacity-75">
                            🔕 {t("recurringTransactions.reminderOff")}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-clay-text-muted">{schedule.wallet.name} • {getCategoryDisplayName(schedule.category, t)}</p>
                    </div>
                    <p className={`font-baloo text-base font-bold ${schedule.type === "INCOME" ? "text-clay-income" : "text-clay-expense"}`}>{formatCurrency(Number(schedule.amount), schedule.wallet?.currency || "VND")}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-clay-sm bg-clay-bg p-3 text-xs shadow-clay-pressed">
                    <div><span className="block text-clay-text-muted">{t("recurringTransactions.cycle")}</span><b className="text-clay-text">{t(`recurringTransactions.frequency.${schedule.frequency}`)} × {schedule.repeatInterval}</b></div>
                    <div><span className="block text-clay-text-muted">{t("recurringTransactions.nextRun")}</span><b className="text-clay-text">{schedule.nextRunAt ? formatDate(schedule.nextRunAt) : "—"}</b></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Button variant="secondary" className="px-2 py-2 text-xs" onClick={() => setDetails(schedule)}>{t("common.detail")}</Button>
                    <Button variant="secondary" className="px-2 py-2 text-xs" onClick={() => { setEditing(schedule); setFormOpen(true); }}>{t("common.edit")}</Button>
                    <Button variant="secondary" className="px-2 py-2 text-xs" disabled={pauseMutation.isPending || resumeMutation.isPending} onClick={() => void toggle(schedule)}>{schedule.isActive ? t("recurringTransactions.pause") : t("recurringTransactions.resume")}</Button>
                    <Button variant="ghost" className="px-2 py-2 text-xs text-clay-expense" onClick={() => setDeleting(schedule)}>{t("common.delete")}</Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Convert Candidate Modal */}
      <Modal
        isOpen={Boolean(recurringCandidate)}
        onClose={() => { setRecurringCandidate(null); setCandidateWalletId(""); }}
        title={t("recurringTransactions.subscription.title", { name: recurringCandidate?.merchantName || "" })}
        footer={
          <>
            <Button
              variant="ghost"
              className="text-sm"
              disabled={recurringConvertMutation.isPending}
              onClick={() => { setRecurringCandidate(null); setCandidateWalletId(""); }}
            >
              {t("common.cancel")}
            </Button>
            <Button
              className="text-sm"
              disabled={recurringConvertMutation.isPending || !candidateWalletId}
              onClick={() => void handleConvertCandidate()}
            >
              {recurringConvertMutation.isPending
                ? t("common.processing")
                : t("recurringTransactions.subscription.confirm")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-clay-text-muted">
            {t("recurringTransactions.subscription.description")}
          </p>
          <Select
            label={t("recurringTransactions.subscription.wallet")}
            value={candidateWalletId}
            onChange={(event) => setCandidateWalletId(event.target.value)}
            disabled={walletsQuery.isLoading || recurringConvertMutation.isPending}
            options={[
              { value: "", label: t("recurringTransactions.form.selectWallet") },
              ...(walletsQuery.data?.data || []).filter((wallet) => !wallet.isArchived).map((wallet) => ({ value: wallet.id, label: `${wallet.name} (${wallet.currency})` })),
            ]}
          />
        </div>
      </Modal>

      <RecurringTransactionFormModal isOpen={formOpen} schedule={editing} isSubmitting={isSaving} onClose={() => { setFormOpen(false); setEditing(undefined); }} onSubmit={(input) => void submit(input)} />
      <RecurringTransactionDetailsModal schedule={details} onClose={() => setDetails(null)} />
      <Modal isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} title={t("recurringTransactions.deleteTitle")} footer={<><Button variant="ghost" className="text-sm" onClick={() => setDeleting(null)}>{t("common.cancel")}</Button><Button className="bg-clay-expense text-sm" disabled={deleteMutation.isPending} onClick={() => void remove()}>{t("common.delete")}</Button></>}>
        <p className="text-sm text-clay-text">{t("recurringTransactions.deleteConfirm")}</p>
      </Modal>
    </Page>
  );
};

export default RecurringTransactionsPage;

