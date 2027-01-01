import React, { useEffect, useMemo, useState } from "react";
import { Header, Page, useLocation, useNavigate, useParams, useSnackbar } from "zmp-ui";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Select } from "@/components/ui/Select";
import { IconGradients, PlusIcon } from "@/components/ui/icons";
import {
  useArchiveSavingGoal,
  useCreateSavingContribution,
  useDeleteSavingContribution,
  useRestoreSavingGoal,
  useSavingContributions,
  useSavingGoal,
  useUpdateSavingContribution,
  useUpdateSavingGoal,
} from "@/hooks/use-saving-goals";
import { useI18n } from "@/i18n";
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";
import { getErrorMessage } from "@/lib/error-message";
import { isFromNotifications } from "@/lib/navigation-state";
import { toLocalDate } from "@/lib/money-input";
import {
  CreateSavingGoalInput,
  SavingContribution,
  SavingContributionInput,
  SavingContributionQuery,
  SavingGoalStatus,
  UpdateSavingGoalInput,
} from "@/types/saving-goal";
import { ContributionFormModal } from "./components/ContributionFormModal";
import { SavingGoalFormModal } from "./components/SavingGoalFormModal";
import { SavingGoalSkeleton } from "./components/SavingGoalSkeleton";

const CONTRIBUTION_PAGE_SIZE = 6;
type GoalAction = "archive" | "restore" | "pause" | "resume";

const statusStyle: Record<SavingGoalStatus, BadgeType> = {
  ACTIVE: "primary",
  PAUSED: "warning",
  COMPLETED: "income",
};

const SavingGoalDetailPage: React.FC = () => {
  const params = useParams<{ id: string }>();
  const goalId = params.id || "";
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const { formatCurrency, formatDate, formatNumber, t } = useI18n();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isContributionOpen, setIsContributionOpen] = useState(false);
  const [editingContribution, setEditingContribution] = useState<SavingContribution | undefined>();
  const [deletingContribution, setDeletingContribution] = useState<SavingContribution | undefined>();
  const [confirmAction, setConfirmAction] = useState<GoalAction | null>(null);
  const [contributionPage, setContributionPage] = useState(1);
  const [contributionSort, setContributionSort] = useState("contributedAt:desc");
  const [contributionSortBy, contributionOrder] = contributionSort.split(":") as [SavingContributionQuery["sortBy"], SavingContributionQuery["order"]];

  const contributionQuery = useMemo<SavingContributionQuery>(() => ({
    sortBy: contributionSortBy,
    order: contributionOrder,
    page: contributionPage,
    limit: CONTRIBUTION_PAGE_SIZE,
  }), [contributionOrder, contributionPage, contributionSortBy]);

  const goalQuery = useSavingGoal(goalId);
  const contributionsQuery = useSavingContributions(goalId, contributionQuery);
  const updateGoalMutation = useUpdateSavingGoal(goalId);
  const archiveMutation = useArchiveSavingGoal();
  const restoreMutation = useRestoreSavingGoal();
  const contributionIdempotency = useIdempotencyKey();
  const createContributionMutation = useCreateSavingContribution(goalId, {
    getIdempotencyKey: contributionIdempotency.getKey,
  });
  const updateContributionMutation = useUpdateSavingContribution(goalId);
  const deleteContributionMutation = useDeleteSavingContribution(goalId);
  const goal = goalQuery.data?.data;
  const contributions = contributionsQuery.data?.data || [];
  const contributionTotalPages = contributionsQuery.data?.meta.totalPages || 0;
  const isGoalActionPending = archiveMutation.isPending || restoreMutation.isPending || updateGoalMutation.isPending;
  const isContributionMutationPending = createContributionMutation.isPending || updateContributionMutation.isPending;
  const canContribute = Boolean(goal && !goal.isArchived && goal.status === "ACTIVE");

  useEffect(() => {
    if (contributionTotalPages > 0 && contributionPage > contributionTotalPages) {
      setContributionPage(contributionTotalPages);
    } else if (!contributionsQuery.isFetching && contributionsQuery.data && contributionTotalPages === 0 && contributionPage > 1) {
      setContributionPage(1);
    }
  }, [contributionPage, contributionTotalPages, contributionsQuery.data, contributionsQuery.isFetching]);

  const showError = (error: unknown, fallback: string) => openSnackbar({ type: "error", text: getErrorMessage(error, fallback) });

  const handleUpdateGoal = (input: CreateSavingGoalInput) => {
    if (!goal) return;
    const changes: UpdateSavingGoalInput = {};
    if (input.name !== goal.name) changes.name = input.name;
    if (Number(input.targetAmount) !== Number(goal.targetAmount)) changes.targetAmount = input.targetAmount;
    if (input.currency !== goal.currency) changes.currency = input.currency;
    if (toLocalDate(input.targetDate) !== toLocalDate(goal.targetDate)) changes.targetDate = input.targetDate;
    if ((input.description || null) !== goal.description) changes.description = input.description;
    if ((input.icon || null) !== goal.icon) changes.icon = input.icon;
    if ((input.color || null) !== goal.color) changes.color = input.color;

    if (Object.keys(changes).length === 0) {
      setIsEditOpen(false);
      openSnackbar({ type: "info", text: t("savingGoal.noChanges") });
      return;
    }

    updateGoalMutation.mutate(changes, {
      onSuccess: () => {
        setIsEditOpen(false);
        openSnackbar({ type: "success", text: t("savingGoal.updateSuccess") });
      },
      onError: (error) => showError(error, t("savingGoal.updateFailed")),
    });
  };

  const handleConfirmedGoalAction = () => {
    if (!confirmAction) return;
    if (confirmAction === "archive" || confirmAction === "restore") {
      const mutation = confirmAction === "archive" ? archiveMutation : restoreMutation;
      mutation.mutate(goalId, {
        onSuccess: () => {
          openSnackbar({ type: "success", text: t(`savingGoal.${confirmAction}Success`) });
          setConfirmAction(null);
        },
        onError: (error) => showError(error, t(`savingGoal.${confirmAction}Failed`)),
      });
      return;
    }

    updateGoalMutation.mutate({ status: confirmAction === "pause" ? "PAUSED" : "ACTIVE" }, {
      onSuccess: () => {
        openSnackbar({ type: "success", text: t(`savingGoal.${confirmAction}Success`) });
        setConfirmAction(null);
      },
      onError: (error) => showError(error, t(`savingGoal.${confirmAction}Failed`)),
    });
  };

  const openCreateContribution = () => {
    contributionIdempotency.resetKey();
    setEditingContribution(undefined);
    setIsContributionOpen(true);
  };

  const openEditContribution = (contribution: SavingContribution) => {
    setEditingContribution(contribution);
    setIsContributionOpen(true);
  };

  const handleContributionSubmit = (input: SavingContributionInput) => {
    if (editingContribution) {
      updateContributionMutation.mutate({ contributionId: editingContribution.id, input }, {
        onSuccess: () => {
          setIsContributionOpen(false);
          setEditingContribution(undefined);
          openSnackbar({ type: "success", text: t("savingGoal.contribution.updateSuccess") });
        },
        onError: (error) => showError(error, t("savingGoal.contribution.updateFailed")),
      });
    } else {
      createContributionMutation.mutate(input, {
        onSuccess: () => {
          contributionIdempotency.resetKey();
          setIsContributionOpen(false);
          setContributionPage(1);
          openSnackbar({ type: "success", text: t("savingGoal.contribution.createSuccess") });
        },
        onError: (error) => showError(error, t("savingGoal.contribution.createFailed")),
      });
    }
  };

  const handleDeleteContribution = () => {
    if (!deletingContribution) return;
    deleteContributionMutation.mutate(deletingContribution.id, {
      onSuccess: () => {
        setDeletingContribution(undefined);
        openSnackbar({ type: "success", text: t("savingGoal.contribution.deleteSuccess") });
      },
      onError: (error) => showError(error, t("savingGoal.contribution.deleteFailed")),
    });
  };

  const actionTitle = confirmAction ? t(`savingGoal.${confirmAction}Title`) : "";
  const actionDescription = confirmAction ? t(`savingGoal.${confirmAction}Description`, { name: goal?.name || "" }) : "";
  const progressType: BadgeType = goal?.status === "COMPLETED" ? "income" : goal?.progress.isOverdue ? "expense" : goal?.status === "PAUSED" ? "warning" : "primary";

  return (
    <Page className="page">
      <Header title={t("savingGoal.detailHeader")} showBackIcon onBackClick={() => isFromNotifications(location.state) ? navigate(-1) : navigate("/saving-goals")} />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        {goalQuery.isLoading && <><SavingGoalSkeleton /><SavingGoalSkeleton /></>}
        {goalQuery.isError && (
          <Card className="flex flex-col items-center gap-3 py-9 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">!</div>
            <div><h1 className="clay-title-h3">{t("savingGoal.detailLoadFailed")}</h1><p className="clay-caption mt-1">{getErrorMessage(goalQuery.error, t("savingGoal.missing"))}</p></div>
            <div className="flex gap-3"><Button variant="ghost" className="text-sm" onClick={() => navigate("/saving-goals")}>{t("savingGoal.listButton")}</Button><Button variant="secondary" className="text-sm" onClick={() => goalQuery.refetch()}>{t("common.retry")}</Button></div>
          </Card>
        )}

        {goal && (
          <>
            <Card className={`relative overflow-hidden p-6 ${goal.isArchived ? "opacity-75" : ""}`}>
              <div className={`absolute -right-10 -top-10 h-36 w-36 rounded-full ${goal.status === "COMPLETED" ? "bg-clay-income/20" : goal.progress.isOverdue ? "bg-clay-expense/15" : "bg-clay-primary/10"}`} />
              <div className="relative flex flex-col items-center text-center">
                <CategoryArtwork icon={goal.icon || "gift"} color={goal.color || "#8B7CF6"} size="lg" archived={goal.isArchived} />
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <h1 className="clay-title-h2">{goal.name}</h1>
                  {goal.isArchived && <Badge type="info">{t("common.archived")}</Badge>}
                  <Badge type={statusStyle[goal.status]}>{t(`savingGoal.status.${goal.status.toLowerCase()}`)}</Badge>
                </div>
                {goal.description && <p className="mt-2 max-w-sm clay-caption">{goal.description}</p>}
                <p className="mt-4 font-baloo text-3xl font-bold text-clay-primary-dark">{formatCurrency(Number(goal.targetAmount), goal.currency)}</p>
                <p className="font-nunito text-xs font-bold uppercase tracking-wider text-clay-text-muted">{t("savingGoal.target")}</p>
              </div>
            </Card>

            {goal.progress.isOverdue && !goal.isArchived && (
              <Card className="flex items-start gap-3 !bg-clay-expense/15 p-4" role="alert">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-expense font-baloo text-xl font-bold text-clay-on-status shadow-clay-raised">!</div>
                <div><h2 className="font-baloo text-lg font-bold text-clay-text">{t("savingGoal.overdueTitle")}</h2><p className="clay-caption mt-1">{t("savingGoal.overdueDescription")}</p></div>
              </Card>
            )}

            <Card className="p-5">
              <div className="flex items-end justify-between gap-3">
                <div><h2 className="clay-title-h3">{t("savingGoal.progress")}</h2><p className="clay-caption">{t(goal.status === "COMPLETED" ? "savingGoal.completedHint" : "savingGoal.progressHint", { days: goal.progress.daysRemaining })}</p></div>
                <span className={`font-baloo text-3xl font-bold ${goal.progress.isOverdue ? "text-clay-expense" : goal.status === "COMPLETED" ? "text-clay-income" : "text-clay-primary"}`}>{formatNumber(Number(goal.progress.progressPercentage), { maximumFractionDigits: 1 })}%</span>
              </div>
              <ProgressBar className="mt-4" value={Number(goal.progress.progressPercentage)} type={progressType} />
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-clay-sm bg-clay-bg p-4 shadow-clay-pressed"><p className="clay-caption">{t("savingGoal.target")}</p><p className="mt-1 font-baloo text-lg font-bold text-clay-text">{formatCurrency(Number(goal.targetAmount), goal.currency)}</p></div>
                <div className="rounded-clay-sm bg-clay-income/10 p-4 shadow-clay-pressed"><p className="clay-caption">{t("savingGoal.saved")}</p><p className="mt-1 font-baloo text-lg font-bold text-clay-income">{formatCurrency(Number(goal.progress.savedAmount), goal.currency)}</p></div>
                <div className="col-span-2 rounded-clay-sm bg-clay-warning/10 p-4 shadow-clay-pressed sm:col-span-1"><p className="clay-caption">{t("savingGoal.remaining")}</p><p className="mt-1 font-baloo text-lg font-bold text-clay-warning">{formatCurrency(Number(goal.progress.remainingAmount), goal.currency)}</p></div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="clay-title-h3 mb-4">{t("savingGoal.info")}</h2>
              <dl className="divide-y divide-clay-text-muted/10">
                <div className="flex justify-between gap-4 py-3"><dt className="clay-caption">{t("savingGoal.deadline")}</dt><dd className="text-right font-nunito text-sm font-bold text-clay-text">{formatDate(goal.targetDate, { day: "2-digit", month: "2-digit", year: "numeric" })}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="clay-caption">{t("savingGoal.daysRemaining")}</dt><dd className={`font-nunito text-sm font-bold ${goal.progress.isOverdue ? "text-clay-expense" : "text-clay-text"}`}>{goal.progress.isOverdue ? t("savingGoal.overdue") : t("savingGoal.days", { count: goal.progress.daysRemaining })}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="clay-caption">{t("savingGoal.contributionCount")}</dt><dd className="font-nunito text-sm font-bold text-clay-text">{goal.progress.contributionCount}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="clay-caption">{t("savingGoal.lastContribution")}</dt><dd className="text-right font-nunito text-sm font-bold text-clay-text">{goal.progress.lastContributionAt ? formatDate(goal.progress.lastContributionAt, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : t("savingGoal.none")}</dd></div>
              </dl>
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div><h2 className="clay-title-h3">{t("savingGoal.contribution.title")}</h2><p className="clay-caption">{t("savingGoal.contribution.hint")}</p></div>
                <Button className="shrink-0 gap-1 px-3 py-2 text-sm" disabled={!canContribute} onClick={openCreateContribution}><PlusIcon size={16} /> {t("savingGoal.contribution.addShort")}</Button>
              </div>
              {!canContribute && !goal.isArchived && <div className="mb-4 rounded-clay-sm bg-clay-warning/15 p-3 font-nunito text-xs font-semibold text-clay-text">{t(goal.status === "PAUSED" ? "savingGoal.contribution.pausedHint" : "savingGoal.contribution.completedHint")}</div>}
              <Select
                label={t("savingGoal.contribution.sort")}
                value={contributionSort}
                onChange={(event) => { setContributionSort(event.target.value); setContributionPage(1); }}
                options={[
                  { value: "contributedAt:desc", label: t("savingGoal.contribution.newest") },
                  { value: "contributedAt:asc", label: t("savingGoal.contribution.oldest") },
                  { value: "amount:desc", label: t("savingGoal.contribution.amountDesc") },
                  { value: "amount:asc", label: t("savingGoal.contribution.amountAsc") },
                ]}
              />

              {contributionsQuery.isLoading && <div className="mt-4 flex flex-col gap-3">{Array.from({ length: 3 }, (_, index) => <div key={index} className="h-20 animate-pulse rounded-clay-sm bg-clay-bg shadow-clay-pressed" />)}</div>}
              {contributionsQuery.isError && (
                <div className="mt-4 flex flex-col items-center gap-2 rounded-clay bg-clay-expense/10 p-5 text-center"><p className="font-baloo font-bold text-clay-text">{t("savingGoal.contribution.loadFailed")}</p><p className="clay-caption">{getErrorMessage(contributionsQuery.error, t("savingGoal.connectionFailed"))}</p><Button variant="secondary" className="mt-1 text-sm" onClick={() => contributionsQuery.refetch()}>{t("common.retry")}</Button></div>
              )}
              {!contributionsQuery.isLoading && !contributionsQuery.isError && contributions.length === 0 && (
                <div className="mt-4 rounded-clay bg-clay-bg p-6 text-center shadow-clay-pressed"><p className="font-baloo font-bold text-clay-text">{t("savingGoal.contribution.empty")}</p><p className="clay-caption mt-1">{t("savingGoal.contribution.emptyHint")}</p>{canContribute && <Button className="mt-4 text-sm" onClick={openCreateContribution}>{t("savingGoal.contribution.addFirst")}</Button>}</div>
              )}
              {!contributionsQuery.isLoading && !contributionsQuery.isError && contributions.length > 0 && (
                <div className="mt-4 divide-y divide-clay-text-muted/10">
                  {contributions.map((contribution) => (
                    <article key={contribution.id} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-clay-sm bg-clay-income/15 font-baloo text-lg font-bold text-clay-income shadow-clay-pressed">+</div>
                      <div className="min-w-0 flex-1"><p className="font-baloo text-lg font-bold text-clay-income">{formatCurrency(Number(contribution.amount), goal.currency)}</p><p className="clay-caption">{formatDate(contribution.contributedAt, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>{contribution.note && <p className="mt-1 break-words font-nunito text-sm text-clay-text">{contribution.note}</p>}</div>
                      {!goal.isArchived && <div className="flex shrink-0 flex-col gap-1"><Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => openEditContribution(contribution)}>{t("common.edit")}</Button><Button variant="ghost" className="px-2 py-1 text-xs text-clay-expense" onClick={() => setDeletingContribution(contribution)}>{t("common.delete")}</Button></div>}
                    </article>
                  ))}
                </div>
              )}
              {contributionTotalPages > 1 && <nav className="mt-5 flex items-center justify-between gap-3" aria-label={t("savingGoal.contribution.paginationLabel")}><Button variant="secondary" className="px-3 text-sm" disabled={contributionPage <= 1 || contributionsQuery.isFetching} onClick={() => setContributionPage((current) => current - 1)}>{t("common.previous")}</Button><span className="font-nunito text-sm font-bold text-clay-text">{t("common.pageOf", { page: contributionPage, total: contributionTotalPages })}</span><Button variant="secondary" className="px-3 text-sm" disabled={contributionPage >= contributionTotalPages || contributionsQuery.isFetching} onClick={() => setContributionPage((current) => current + 1)}>{t("common.next")}</Button></nav>}
            </Card>

            <Card className="flex flex-col gap-3 p-5">
              <h2 className="clay-title-h3">{t("savingGoal.management")}</h2>
              {!goal.isArchived ? (
                <>
                  <Button fullWidth onClick={() => setIsEditOpen(true)}>{t("savingGoal.edit")}</Button>
                  {goal.status === "ACTIVE" && <Button variant="secondary" fullWidth onClick={() => setConfirmAction("pause")}>{t("savingGoal.pause")}</Button>}
                  {goal.status === "PAUSED" && <Button variant="secondary" fullWidth onClick={() => setConfirmAction("resume")}>{t("savingGoal.resume")}</Button>}
                  <Button variant="ghost" fullWidth className="text-clay-expense" onClick={() => setConfirmAction("archive")}>{t("savingGoal.archive")}</Button>
                  <p className="clay-caption text-center">{t("savingGoal.archiveHint")}</p>
                </>
              ) : (
                <><Button fullWidth disabled={restoreMutation.isPending} onClick={() => setConfirmAction("restore")}>{restoreMutation.isPending ? t("common.processing") : t("savingGoal.restore")}</Button><p className="clay-caption text-center">{t("savingGoal.restoreHint")}</p></>
              )}
            </Card>
          </>
        )}
      </main>

      {goal && !goal.isArchived && <SavingGoalFormModal isOpen={isEditOpen} goal={goal} isSubmitting={updateGoalMutation.isPending} onClose={() => setIsEditOpen(false)} onSubmit={handleUpdateGoal} />}
      {goal && !goal.isArchived && <ContributionFormModal isOpen={isContributionOpen} contribution={editingContribution} currency={goal.currency} isSubmitting={isContributionMutationPending} onClose={() => { setIsContributionOpen(false); setEditingContribution(undefined); }} onSubmit={handleContributionSubmit} />}

      <Modal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={actionTitle}
        footer={<><Button variant="ghost" className="px-4 text-sm" disabled={isGoalActionPending} onClick={() => setConfirmAction(null)}>{t("common.cancel")}</Button><Button className={`px-4 text-sm ${confirmAction === "archive" ? "bg-clay-expense" : ""}`} disabled={isGoalActionPending} onClick={handleConfirmedGoalAction}>{isGoalActionPending ? t("common.processing") : t(`savingGoal.${confirmAction}Confirm`)}</Button></>}
      >
        <p className="clay-body text-sm">{actionDescription}</p>
      </Modal>

      <Modal
        isOpen={Boolean(deletingContribution)}
        onClose={() => setDeletingContribution(undefined)}
        title={t("savingGoal.contribution.deleteTitle")}
        footer={<><Button variant="ghost" className="px-4 text-sm" disabled={deleteContributionMutation.isPending} onClick={() => setDeletingContribution(undefined)}>{t("common.cancel")}</Button><Button className="bg-clay-expense px-4 text-sm" disabled={deleteContributionMutation.isPending} onClick={handleDeleteContribution}>{deleteContributionMutation.isPending ? t("common.processing") : t("common.delete")}</Button></>}
      >
        <p className="clay-body text-sm">{t("savingGoal.contribution.deleteDescription", { amount: deletingContribution && goal ? formatCurrency(Number(deletingContribution.amount), goal.currency) : "" })}</p>
      </Modal>
    </Page>
  );
};

export default SavingGoalDetailPage;
