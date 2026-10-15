import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Header, Page, useLocation, useNavigate, useSnackbar } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { IconGradients, PlusIcon, SavingGoalIcon } from "@/components/ui/icons";
import { useCreateSavingGoal, useSavingGoals } from "@/hooks/use-saving-goals";
import { useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";
import { isFromAIRecommendations, isFromReports } from "@/lib/navigation-state";
import { toLocalDate } from "@/lib/money-input";
import {
  CreateSavingGoalInput,
  SavingGoalQuery,
  SavingGoalSortField,
  SavingGoalSortOrder,
  SavingGoalStatus,
} from "@/types/saving-goal";
import { SavingGoalCard } from "./components/SavingGoalCard";
import { SavingGoalFormModal } from "./components/SavingGoalFormModal";
import { SavingGoalSkeleton } from "./components/SavingGoalSkeleton";
import { addCalendarDays, todayInBusinessTime } from "@/lib/business-time";

const PAGE_SIZE = 6;
type StatusFilter = "ALL" | SavingGoalStatus;
type DueFilter = "ALL" | "OVERDUE" | "NEXT_30_DAYS" | "CUSTOM";

function endOfLocalDay(value: string): string | undefined {
  return value || undefined;
}

function startOfLocalDay(value: string): string | undefined {
  return value || undefined;
}

const SavingGoalsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [dueFilter, setDueFilter] = useState<DueFilter>("ALL");
  const [dueFrom, setDueFrom] = useState("");
  const [dueTo, setDueTo] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sort, setSort] = useState("targetDate:asc");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [sortBy, order] = sort.split(":") as [SavingGoalSortField, SavingGoalSortOrder];

  const dueRange = useMemo(() => {
    if (dueFilter === "OVERDUE") return { dueTo: addCalendarDays(todayInBusinessTime(), -1) };
    if (dueFilter === "NEXT_30_DAYS") {
      const today = todayInBusinessTime();
      return { dueFrom: today, dueTo: addCalendarDays(today, 30) };
    }
    if (dueFilter === "CUSTOM") return { dueFrom: startOfLocalDay(dueFrom), dueTo: endOfLocalDay(dueTo) };
    return {};
  }, [dueFilter, dueFrom, dueTo]);

  const query = useMemo<SavingGoalQuery>(() => ({
    ...(deferredSearch ? { search: deferredSearch } : {}),
    ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
    ...(dueRange.dueFrom ? { dueFrom: dueRange.dueFrom } : {}),
    ...(dueRange.dueTo ? { dueTo: dueRange.dueTo } : {}),
    includeArchived,
    sortBy,
    order,
    page,
    limit: PAGE_SIZE,
  }), [deferredSearch, dueRange.dueFrom, dueRange.dueTo, includeArchived, order, page, sortBy, statusFilter]);

  const goalsQuery = useSavingGoals(query);
  const createMutation = useCreateSavingGoal();
  const goals = goalsQuery.data?.data || [];
  const totalItems = goalsQuery.data?.meta?.total ?? goals.length;
  const totalPages = goalsQuery.data?.meta?.totalPages ?? (goals.length > 0 ? 1 : 0);
  const completedOnPage = goals.filter((goal) => goal.status === "COMPLETED" && !goal.isArchived).length;

  useEffect(() => setPage(1), [deferredSearch, dueFilter, dueFrom, dueTo, includeArchived, sort, statusFilter]);

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
    else if (!goalsQuery.isFetching && goalsQuery.data && totalPages === 0 && page > 1) setPage(1);
  }, [goalsQuery.data, goalsQuery.isFetching, page, totalPages]);

  const isFiltered = Boolean(deferredSearch) || statusFilter !== "ALL" || dueFilter !== "ALL" || includeArchived;

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setDueFilter("ALL");
    setDueFrom("");
    setDueTo("");
    setIncludeArchived(false);
    setSort("targetDate:asc");
  };

  const handleCreate = (input: CreateSavingGoalInput) => {
    createMutation.mutate(input, {
      onSuccess: (response) => {
        setIsCreateOpen(false);
        openSnackbar({ type: "success", text: t("savingGoal.createSuccess") });
        navigate(`/saving-goals/${response.data.id}`);
      },
      onError: (error) => openSnackbar({ type: "error", text: getErrorMessage(error, t("savingGoal.createFailed")) }),
    });
  };

  return (
    <Page className="page">
      <Header
        title={t("savingGoal.header")}
        showBackIcon
        onBackClick={() => isFromAIRecommendations(location.state) || isFromReports(location.state) ? navigate(-1) : navigate("/")}
      />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        <Card className="relative overflow-hidden !bg-clay-primary-dark p-5 !text-clay-on-primary">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-clay-income/25" />
          <div className="absolute -bottom-12 left-24 h-28 w-28 rounded-full bg-clay-on-primary/10" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-clay bg-clay-income shadow-clay-raised"><SavingGoalIcon size={29} /></div>
              <p className="font-nunito text-sm font-bold text-clay-on-primary">{t("savingGoal.overview")}</p>
              <p className="font-baloo text-3xl font-bold text-clay-on-primary">{goalsQuery.isLoading ? "—" : totalItems}</p>
              <p className="font-nunito text-xs font-semibold text-clay-on-primary/80">{t("savingGoal.resultCount")}</p>
              {completedOnPage > 0 && <span className="mt-3 inline-flex rounded-full bg-clay-income px-3 py-1 font-nunito text-xs font-bold text-clay-on-status">{t("savingGoal.completedCount", { count: completedOnPage })}</span>}
            </div>
            <Button variant="secondary" className="gap-1 px-4 py-2 text-sm" onClick={() => setIsCreateOpen(true)}><PlusIcon size={17} /> {t("savingGoal.createShort")}</Button>
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-4">
          <Tabs
            activeTab={statusFilter}
            onChange={(key) => setStatusFilter(key as StatusFilter)}
            tabs={[
              { key: "ALL", label: t("savingGoal.status.all") },
              { key: "ACTIVE", label: t("savingGoal.status.active") },
              { key: "PAUSED", label: t("savingGoal.status.paused") },
              { key: "COMPLETED", label: t("savingGoal.status.completed") },
            ]}
          />
          <Input
            label={t("savingGoal.filters.searchLabel")}
            value={search}
            maxLength={200}
            placeholder={t("savingGoal.filters.searchPlaceholder")}
            onChange={(event) => setSearch(event.target.value)}
            endAdornment={<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label={t("savingGoal.filters.deadline")}
              value={dueFilter}
              onChange={(event) => setDueFilter(event.target.value as DueFilter)}
              options={[
                { value: "ALL", label: t("savingGoal.filters.allDeadlines") },
                { value: "OVERDUE", label: t("savingGoal.filters.overdue") },
                { value: "NEXT_30_DAYS", label: t("savingGoal.filters.next30Days") },
                { value: "CUSTOM", label: t("savingGoal.filters.custom") },
              ]}
            />
            <Select
              label={t("savingGoal.filters.sort")}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              options={[
                { value: "targetDate:asc", label: t("savingGoal.sort.deadlineAsc") },
                { value: "targetDate:desc", label: t("savingGoal.sort.deadlineDesc") },
                { value: "targetAmount:desc", label: t("savingGoal.sort.amountDesc") },
                { value: "targetAmount:asc", label: t("savingGoal.sort.amountAsc") },
                { value: "name:asc", label: t("savingGoal.sort.nameAsc") },
                { value: "updatedAt:desc", label: t("savingGoal.sort.updatedDesc") },
              ]}
            />
          </div>
          {dueFilter === "CUSTOM" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <LocalizedDateInput type="date" label={t("savingGoal.filters.dueFrom")} max={dueTo || undefined} value={dueFrom} onChange={(event) => { const value = event.target.value; setDueFrom(value); if (dueTo && value > dueTo) setDueTo(value); }} />
              <LocalizedDateInput type="date" label={t("savingGoal.filters.dueTo")} min={dueFrom || undefined} value={dueTo} onChange={(event) => { const value = event.target.value; setDueTo(value); if (dueFrom && value < dueFrom) setDueFrom(value); }} />
            </div>
          )}
          <label className="flex cursor-pointer items-center gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
            <input type="checkbox" checked={includeArchived} className="h-4 w-4 accent-clay-primary" onChange={(event) => setIncludeArchived(event.target.checked)} />
            <span>
              <span className="block font-nunito text-sm font-bold text-clay-text">{t("savingGoal.filters.includeArchived")}</span>
              <span className="clay-caption block">{t("savingGoal.filters.includeArchivedHint")}</span>
            </span>
          </label>
          {isFiltered && <Button variant="ghost" className="self-end px-3 text-sm" onClick={resetFilters}>{t("savingGoal.filters.reset")}</Button>}
        </Card>

        <section aria-labelledby="saving-goal-list-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div><h2 id="saving-goal-list-heading" className="clay-title-h2">{t("savingGoal.list")}</h2><p className="clay-caption">{t("common.results", { count: totalItems })}</p></div>
            {goalsQuery.isFetching && !goalsQuery.isLoading && <span className="clay-caption animate-pulse">{t("savingGoal.syncing")}</span>}
          </div>

          {goalsQuery.isLoading && <div className="flex flex-col gap-3" aria-label={t("savingGoal.loading")}><SavingGoalSkeleton /><SavingGoalSkeleton /><SavingGoalSkeleton /></div>}
          {goalsQuery.isError && (
            <Card className="flex flex-col items-center gap-3 py-9 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">!</div>
              <div><h3 className="clay-title-h3">{t("savingGoal.loadFailed")}</h3><p className="clay-caption mt-1">{getErrorMessage(goalsQuery.error, t("savingGoal.connectionFailed"))}</p></div>
              <Button variant="secondary" className="text-sm" onClick={() => goalsQuery.refetch()}>{t("common.retry")}</Button>
            </Card>
          )}
          {!goalsQuery.isLoading && !goalsQuery.isError && goals.length === 0 && (
            <Card className="flex flex-col items-center gap-4 py-9 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-clay-lg bg-clay-income/20 shadow-clay-pressed"><SavingGoalIcon size={34} /></div>
              <div><h3 className="clay-title-h3">{isFiltered ? t("savingGoal.notFound") : t("savingGoal.empty")}</h3><p className="clay-caption mt-1 max-w-xs">{isFiltered ? t("savingGoal.filteredHint") : t("savingGoal.emptyHint")}</p></div>
              {isFiltered ? <Button variant="secondary" className="text-sm" onClick={resetFilters}>{t("savingGoal.filters.reset")}</Button> : <Button className="text-sm" onClick={() => setIsCreateOpen(true)}>{t("savingGoal.createFirst")}</Button>}
            </Card>
          )}
          {goals.map((goal) => <SavingGoalCard key={goal.id} goal={goal} onClick={() => navigate(`/saving-goals/${goal.id}`)} />)}
          {totalPages > 1 && (
            <nav className="flex items-center justify-between gap-3 pt-2" aria-label={t("savingGoal.paginationLabel")}>
              <Button variant="secondary" className="px-4 text-sm" disabled={page <= 1 || goalsQuery.isFetching} onClick={() => setPage((current) => current - 1)}>{t("common.previous")}</Button>
              <span className="font-nunito text-sm font-bold text-clay-text">{t("common.pageOf", { page, total: totalPages })}</span>
              <Button variant="secondary" className="px-4 text-sm" disabled={page >= totalPages || goalsQuery.isFetching} onClick={() => setPage((current) => current + 1)}>{t("common.next")}</Button>
            </nav>
          )}
        </section>
      </main>

      <SavingGoalFormModal isOpen={isCreateOpen} isSubmitting={createMutation.isPending} onClose={() => setIsCreateOpen(false)} onSubmit={handleCreate} />
    </Page>
  );
};

export default SavingGoalsPage;
