import React, { useState } from "react";
import { Header, Page, useLocation, useNavigate, useParams, useSnackbar } from "zmp-ui";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { BudgetIcon, IconGradients, RefreshIcon } from "@/components/ui/icons";
import {
  useArchiveBudget,
  useBudget,
  useRestoreBudget,
  useToggleBudgetAutoRenew,
  useUpdateBudget,
} from "@/hooks/use-budgets";
import { useI18n } from "@/i18n";
import { getCategoryDisplayName } from "@/lib/category-format";
import { getErrorMessage } from "@/lib/error-message";
import { isFromNotifications, isFromReports } from "@/lib/navigation-state";
import { BudgetUsageStatus, CreateBudgetInput } from "@/types/budget";
import { BudgetFormModal } from "./components/BudgetFormModal";
import { BudgetSkeleton } from "./components/BudgetSkeleton";

const usageStyle: Record<BudgetUsageStatus, BadgeType> = {
  ON_TRACK: "income",
  NEAR_LIMIT: "warning",
  EXCEEDED: "expense",
};

const BudgetDetailPage: React.FC = () => {
  const params = useParams<{ id: string }>();
  const budgetId = params.id || "";
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const { formatCurrency, formatDate, formatNumber, t } = useI18n();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"archive" | "restore" | null>(null);
  const budgetQuery = useBudget(budgetId);
  const updateMutation = useUpdateBudget(budgetId);
  const archiveMutation = useArchiveBudget();
  const restoreMutation = useRestoreBudget();
  const toggleAutoRenewMutation = useToggleBudgetAutoRenew(budgetId);
  const budget = budgetQuery.data?.data;
  const isActionPending = archiveMutation.isPending || restoreMutation.isPending;

  const showError = (error: unknown, fallback: string) => {
    openSnackbar({ type: "error", text: getErrorMessage(error, fallback) });
  };

  const handleToggleAutoRenew = () => {
    if (!budget) return;
    const nextState = !budget.autoRenew;
    toggleAutoRenewMutation.mutate(nextState, {
      onSuccess: () => {
        openSnackbar({
          type: "success",
          text: nextState ? t("budget.autoRenewResumed") : t("budget.autoRenewPausedMsg"),
        });
      },
      onError: (error) => showError(error, t("budget.toggleRenewFailed")),
    });
  };

  const handleUpdate = (input: CreateBudgetInput) => {
    updateMutation.mutate(input, {
      onSuccess: () => {
        setIsEditOpen(false);
        openSnackbar({ type: "success", text: t("budget.updateSuccess") });
      },
      onError: (error) => showError(error, t("budget.updateFailed")),
    });
  };

  const handleConfirmedAction = () => {
    if (!confirmAction) return;
    const mutation = confirmAction === "archive" ? archiveMutation : restoreMutation;
    mutation.mutate(budgetId, {
      onSuccess: () => {
        openSnackbar({ type: "success", text: t(confirmAction === "archive" ? "budget.archiveSuccess" : "budget.restoreSuccess") });
        setConfirmAction(null);
      },
      onError: (error) => showError(error, t(confirmAction === "archive" ? "budget.archiveFailed" : "budget.restoreFailed")),
    });
  };

  return (
    <Page className="page">
      <Header title={t("budget.detailHeader")} showBackIcon onBackClick={() => isFromNotifications(location.state) || isFromReports(location.state) ? navigate(-1) : navigate("/budgets")} />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        {budgetQuery.isLoading && <><BudgetSkeleton /><BudgetSkeleton /></>}

        {budgetQuery.isError && (
          <Card className="flex flex-col items-center gap-3 py-9 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">!</div>
            <div>
              <h1 className="clay-title-h3">{t("budget.detailLoadFailed")}</h1>
              <p className="clay-caption mt-1">{getErrorMessage(budgetQuery.error, t("budget.missing"))}</p>
            </div>
            <div className="flex gap-3">
              <Button variant="ghost" className="text-sm" onClick={() => navigate("/budgets")}>{t("budget.listButton")}</Button>
              <Button variant="secondary" className="text-sm" onClick={() => budgetQuery.refetch()}>{t("common.retry")}</Button>
            </div>
          </Card>
        )}

        {budget && (
          <>
            <Card className={`relative overflow-hidden p-6 ${budget.isArchived ? "opacity-75" : ""}`}>
              <div className={`absolute -right-10 -top-10 h-36 w-36 rounded-full ${budget.usage.status === "EXCEEDED" ? "bg-clay-expense/15" : budget.usage.status === "NEAR_LIMIT" ? "bg-clay-warning/20" : "bg-clay-primary/10"}`} />
              <div className="relative flex flex-col items-center text-center">
                {budget.category ? (
                  <CategoryArtwork icon={budget.category.icon} color={budget.category.color} size="lg" archived={budget.isArchived} />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-clay-lg bg-clay-warning/20 shadow-clay-raised"><BudgetIcon size={38} /></div>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <h1 className="clay-title-h2">{budget.name}</h1>
                  {budget.isArchived && <Badge type="info">{t("common.archived")}</Badge>}
                  <Badge type={usageStyle[budget.usage.status]}>{t(`budget.usageStatus.${budget.usage.status.toLowerCase()}`)}</Badge>
                </div>
                <p className="mt-1 clay-caption">
                  {budget.category ? getCategoryDisplayName(budget.category, t) : t("budget.overall")}
                  {" · "}{t(`budget.period.${budget.period.toLowerCase()}`)}
                </p>
                <p className="mt-4 font-baloo text-3xl font-bold text-clay-primary-dark">{formatCurrency(Number(budget.amount), budget.currency)}</p>
                <p className="font-nunito text-xs font-bold uppercase tracking-wider text-clay-text-muted">{t("budget.limit")}</p>
              </div>
            </Card>

            {budget.usage.status !== "ON_TRACK" && !budget.isArchived && (
              <Card className={`flex items-start gap-3 p-4 ${budget.usage.status === "EXCEEDED" ? "!bg-clay-expense/15" : "!bg-clay-warning/20"}`} role="alert">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-baloo text-xl font-bold shadow-clay-raised ${budget.usage.status === "EXCEEDED" ? "bg-clay-expense text-clay-on-status" : "bg-clay-warning text-clay-on-status"}`}>!</div>
                <div>
                  <h2 className="font-baloo text-lg font-bold text-clay-text">{t(budget.usage.status === "EXCEEDED" ? "budget.alert.exceededTitle" : "budget.alert.nearTitle")}</h2>
                  <p className="clay-caption mt-1">{t(budget.usage.status === "EXCEEDED" ? "budget.alert.exceededDescription" : "budget.alert.nearDescription", { threshold: Number(budget.alertThreshold) })}</p>
                </div>
              </Card>
            )}

            <Card className="p-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="clay-title-h3">{t("budget.usage")}</h2>
                  <p className="clay-caption">{t("budget.alertThreshold", { threshold: Number(budget.alertThreshold) })}</p>
                </div>
                <span className={`font-baloo text-3xl font-bold ${budget.usage.status === "EXCEEDED" ? "text-clay-expense" : budget.usage.status === "NEAR_LIMIT" ? "text-clay-warning" : "text-clay-income"}`}>
                  {formatNumber(Number(budget.usage.usagePercentage), { maximumFractionDigits: 1 })}%
                </span>
              </div>
              <ProgressBar className="mt-4" value={Number(budget.usage.usagePercentage)} type={usageStyle[budget.usage.status]} />
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-clay-sm bg-clay-expense/10 p-4 shadow-clay-pressed">
                  <p className="clay-caption">{t("budget.spent")}</p>
                  <p className="mt-1 font-baloo text-xl font-bold text-clay-expense">{formatCurrency(Number(budget.usage.spentAmount), budget.currency)}</p>
                </div>
                <div className="rounded-clay-sm bg-clay-income/10 p-4 shadow-clay-pressed">
                  <p className="clay-caption">{t("budget.remaining")}</p>
                  <p className={`mt-1 font-baloo text-xl font-bold ${Number(budget.usage.remainingAmount) < 0 ? "text-clay-expense" : "text-clay-income"}`}>{formatCurrency(Number(budget.usage.remainingAmount), budget.currency)}</p>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="clay-title-h3 mb-4">{t("budget.info")}</h2>
              <dl className="divide-y divide-clay-text-muted/10">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="clay-caption">{t("budget.status")}</dt>
                  <dd><Badge type={budget.usage.timeStatus === "ACTIVE" ? "income" : budget.usage.timeStatus === "UPCOMING" ? "info" : "warning"}>{t(`budget.timeStatus.${budget.usage.timeStatus.toLowerCase()}`)}</Badge></dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="clay-caption">{t("budget.dateRange")}</dt>
                  <dd className="text-right font-nunito text-sm font-bold text-clay-text">
                    {formatDate(budget.startDate, { day: "2-digit", month: "2-digit", year: "numeric" })}
                    {" – "}{formatDate(budget.endDate, { day: "2-digit", month: "2-digit", year: "numeric" })}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="clay-caption">{t("budget.transactionCount")}</dt>
                  <dd className="font-nunito text-sm font-bold text-clay-text">{budget.usage.transactionCount}</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="clay-caption">{t("budget.lastExpense")}</dt>
                  <dd className="text-right font-nunito text-sm font-bold text-clay-text">
                    {budget.usage.lastTransactionAt
                      ? formatDate(budget.usage.lastTransactionAt, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
                      : t("budget.noExpense")}
                  </dd>
                </div>
              </dl>
            </Card>

            {budget.isRecurring && (
              <Card className="flex flex-col gap-4 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-clay-sm bg-clay-primary/15 text-clay-primary shadow-clay-pressed">
                      <RefreshIcon size={20} />
                    </div>
                    <div>
                      <h2 className="clay-title-h3">{t("budget.autoRenewTitle")}</h2>
                      <p className="clay-caption">{budget.autoRenew ? t("budget.autoRenewActiveDesc") : t("budget.autoRenewPausedDesc")}</p>
                    </div>
                  </div>
                  <Button
                    variant={budget.autoRenew ? "secondary" : "primary"}
                    className="px-3 py-1.5 text-xs"
                    disabled={toggleAutoRenewMutation.isPending || budget.isArchived}
                    onClick={handleToggleAutoRenew}
                  >
                    {toggleAutoRenewMutation.isPending
                      ? t("common.processing")
                      : budget.autoRenew
                        ? t("budget.pauseAutoRenew")
                        : t("budget.resumeAutoRenew")}
                  </Button>
                </div>

                <div className="flex flex-col gap-1.5 rounded-clay-sm bg-clay-bg p-3 text-xs shadow-clay-pressed">
                  <div className="flex justify-between">
                    <span className="font-nunito text-clay-text-muted">{t("budget.rolloverPolicy")}:</span>
                    <span className="font-nunito font-bold text-clay-text">{t(`budget.rollover.${budget.rolloverMode.toLowerCase()}`)}</span>
                  </div>
                  {Number(budget.rolloverAmount) !== 0 && (
                    <div className="flex justify-between">
                      <span className="font-nunito text-clay-text-muted">{t("budget.rolloverAmount")}:</span>
                      <span className="font-baloo font-bold text-clay-primary">
                        {Number(budget.rolloverAmount) > 0 ? "+" : ""}
                        {formatCurrency(Number(budget.rolloverAmount), budget.currency)}
                      </span>
                    </div>
                  )}
                </div>
              </Card>
            )}

            <Card className="flex flex-col gap-3 p-5">
              <h2 className="clay-title-h3">{t("budget.management")}</h2>
              {!budget.isArchived ? (
                <>
                  <Button fullWidth onClick={() => setIsEditOpen(true)}>{t("budget.edit")}</Button>
                  <Button variant="ghost" fullWidth className="text-clay-expense" onClick={() => setConfirmAction("archive")}>{t("budget.archive")}</Button>
                  <p className="clay-caption text-center">{t("budget.archiveHint")}</p>
                </>
              ) : (
                <>
                  <Button fullWidth disabled={restoreMutation.isPending} onClick={() => setConfirmAction("restore")}>{restoreMutation.isPending ? t("common.processing") : t("budget.restore")}</Button>
                  <p className="clay-caption text-center">{t("budget.restoreHint")}</p>
                </>
              )}
            </Card>
          </>
        )}
      </main>

      {budget && !budget.isArchived && (
        <BudgetFormModal
          isOpen={isEditOpen}
          budget={budget}
          isSubmitting={updateMutation.isPending}
          onClose={() => setIsEditOpen(false)}
          onSubmit={handleUpdate}
        />
      )}

      <Modal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={t(confirmAction === "archive" ? "budget.archiveTitle" : "budget.restoreTitle")}
        footer={(
          <>
            <Button variant="ghost" className="px-4 text-sm" disabled={isActionPending} onClick={() => setConfirmAction(null)}>{t("common.cancel")}</Button>
            <Button
              className={`px-4 text-sm ${confirmAction === "archive" ? "bg-clay-expense" : ""}`}
              disabled={isActionPending}
              onClick={handleConfirmedAction}
            >
              {isActionPending ? t("common.processing") : t(confirmAction === "archive" ? "budget.archiveConfirm" : "budget.restoreConfirm")}
            </Button>
          </>
        )}
      >
        <p className="clay-body text-sm">{t(confirmAction === "archive" ? "budget.archiveDescription" : "budget.restoreDescription", { name: budget?.name || "" })}</p>
      </Modal>
    </Page>
  );
};

export default BudgetDetailPage;
