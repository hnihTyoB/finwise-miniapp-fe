import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Header, Page, useLocation, useNavigate, useSnackbar } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { BudgetIcon, IconGradients, PlusIcon } from "@/components/ui/icons";
import { useBudgets, useCreateBudget } from "@/hooks/use-budgets";
import { useCategoryTree } from "@/hooks/use-categories";
import { useI18n } from "@/i18n";
import { getCategoryDisplayName } from "@/lib/category-format";
import { getErrorMessage } from "@/lib/error-message";
import { isFromAIRecommendations, isFromReports } from "@/lib/navigation-state";
import {
  BudgetPeriod,
  BudgetQuery,
  BudgetSortField,
  BudgetSortOrder,
  BudgetType,
  CreateBudgetInput,
} from "@/types/budget";
import { CategoryTreeNode } from "@/types/category";
import { BudgetCard } from "./components/BudgetCard";
import { BudgetFormModal } from "./components/BudgetFormModal";
import { BudgetSkeleton } from "./components/BudgetSkeleton";
import { todayInBusinessTime } from "@/lib/business-time";
import { analytics } from "@/lib/analytics";

const PAGE_SIZE = 6;
type TypeFilter = "ALL" | BudgetType;
type PeriodFilter = "ALL" | BudgetPeriod;
type TimeFilter = "ALL" | "CURRENT" | "DATE";

function localToday(): string {
  return todayInBusinessTime();
}

function activeAtForFilter(timeFilter: TimeFilter, date: string): string | undefined {
  if (timeFilter === "ALL") return undefined;
  if (timeFilter === "CURRENT") return todayInBusinessTime();
  return date || undefined;
}

function flattenExpenseCategories(nodes: CategoryTreeNode[] = [], depth = 0): Array<{ category: CategoryTreeNode; depth: number }> {
  if (!Array.isArray(nodes)) return [];
  return nodes.flatMap((node) => [
    ...(node?.type === "EXPENSE" && !node?.isArchived ? [{ category: node, depth }] : []),
    ...flattenExpenseCategories(node?.children || [], depth + 1),
  ]);
}

const BudgetsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("ALL");
  const [categoryId, setCategoryId] = useState("");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("ALL");
  const [filterDate, setFilterDate] = useState(localToday);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sort, setSort] = useState("startDate:desc");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [sortBy, order] = sort.split(":") as [BudgetSortField, BudgetSortOrder];
  const activeAt = useMemo(() => activeAtForFilter(timeFilter, filterDate), [filterDate, timeFilter]);

  const query = useMemo<BudgetQuery>(() => ({
    ...(deferredSearch ? { search: deferredSearch } : {}),
    ...(typeFilter !== "ALL" ? { type: typeFilter } : {}),
    ...(periodFilter !== "ALL" ? { period: periodFilter } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(activeAt ? { activeAt } : {}),
    includeArchived,
    sortBy,
    order,
    page,
    limit: PAGE_SIZE,
  }), [activeAt, categoryId, deferredSearch, includeArchived, order, page, periodFilter, sortBy, typeFilter]);

  const budgetsQuery = useBudgets(query);
  const categoriesQuery = useCategoryTree({ type: "EXPENSE", source: "ALL", includeArchived: false });
  const createMutation = useCreateBudget();
  const budgets = budgetsQuery.data?.data || [];
  const totalItems = budgetsQuery.data?.meta?.total ?? budgets.length;
  const totalPages = budgetsQuery.data?.meta?.totalPages ?? (budgets.length > 0 ? 1 : 0);
  const alertCount = budgets.filter((budget) => !budget.isArchived && budget.usage?.status !== "ON_TRACK").length;

  useEffect(() => {
    setPage(1);
  }, [categoryId, deferredSearch, filterDate, includeArchived, periodFilter, sort, timeFilter, typeFilter]);

  useEffect(() => {
    if (typeFilter === "OVERALL") setCategoryId("");
  }, [typeFilter]);

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      setPage(totalPages);
    } else if (!budgetsQuery.isFetching && budgetsQuery.data && totalPages === 0 && page > 1) {
      setPage(1);
    }
  }, [budgetsQuery.data, budgetsQuery.isFetching, page, totalPages]);

  const categoryOptions = useMemo(() => [
    { value: "", label: t("budget.filters.allCategories") },
    ...flattenExpenseCategories(categoriesQuery.data?.data || []).map(({ category, depth }) => ({
      value: category.id,
      label: `${"— ".repeat(Math.min(depth, 3))}${getCategoryDisplayName(category, t)}`,
    })),
  ], [categoriesQuery.data?.data, t]);

  const isFiltered = Boolean(deferredSearch)
    || typeFilter !== "ALL"
    || periodFilter !== "ALL"
    || Boolean(categoryId)
    || timeFilter !== "ALL"
    || includeArchived;

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setPeriodFilter("ALL");
    setCategoryId("");
    setTimeFilter("ALL");
    setFilterDate(localToday());
    setIncludeArchived(false);
    setSort("startDate:desc");
  };

  const handleCreate = (input: CreateBudgetInput) => {
    createMutation.mutate(input, {
      onSuccess: (response) => {
        analytics.trackBudgetCreated({
          period: response.data.period,
          has_alert_threshold: Boolean(response.data.alertThreshold),
        });
        setIsCreateOpen(false);
        openSnackbar({ type: "success", text: t("budget.createSuccess") });
        navigate(`/budgets/${response.data.id}`);
      },
      onError: (error) => openSnackbar({ type: "error", text: getErrorMessage(error, t("budget.createFailed")) }),
    });
  };

  return (
    <Page className="page">
      <Header
        title={t("budget.header")}
        showBackIcon
        onBackClick={() => isFromAIRecommendations(location.state) || isFromReports(location.state) ? navigate(-1) : navigate("/")}
      />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        <Card className="relative overflow-hidden !bg-clay-primary-dark p-5 !text-clay-on-primary">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-clay-warning/25" />
          <div className="absolute -bottom-12 left-24 h-28 w-28 rounded-full bg-clay-on-primary/10" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-clay bg-clay-warning shadow-clay-raised">
                <BudgetIcon size={29} />
              </div>
              <p className="font-nunito text-sm font-bold text-clay-on-primary">{t("budget.overview")}</p>
              <p className="font-baloo text-3xl font-bold text-clay-on-primary">{budgetsQuery.isLoading ? "—" : totalItems}</p>
              <p className="font-nunito text-xs font-semibold text-clay-on-primary/80">{t("budget.resultCount")}</p>
              {alertCount > 0 && (
                <span className="mt-3 inline-flex rounded-full bg-clay-warning px-3 py-1 font-nunito text-xs font-bold text-clay-on-status">
                  {t("budget.alertCount", { count: alertCount })}
                </span>
              )}
            </div>
            <Button variant="secondary" className="gap-1 px-4 py-2 text-sm" onClick={() => setIsCreateOpen(true)}>
              <PlusIcon size={17} /> {t("budget.createShort")}
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-4">
          <Tabs
            activeTab={typeFilter}
            onChange={(key) => setTypeFilter(key as TypeFilter)}
            tabs={[
              { key: "ALL", label: t("budget.type.all") },
              { key: "CATEGORY", label: t("budget.type.category") },
              { key: "OVERALL", label: t("budget.type.overall") },
            ]}
          />

          <Input
            label={t("budget.filters.searchLabel")}
            value={search}
            maxLength={200}
            placeholder={t("budget.filters.searchPlaceholder")}
            onChange={(event) => setSearch(event.target.value)}
            endAdornment={(
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
              </svg>
            )}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label={t("budget.filters.period")}
              value={periodFilter}
              onChange={(event) => setPeriodFilter(event.target.value as PeriodFilter)}
              options={[
                { value: "ALL", label: t("budget.period.all") },
                { value: "WEEKLY", label: t("budget.period.weekly") },
                { value: "MONTHLY", label: t("budget.period.monthly") },
                { value: "YEARLY", label: t("budget.period.yearly") },
                { value: "CUSTOM", label: t("budget.period.custom") },
              ]}
            />
            <Select
              label={t("budget.filters.category")}
              value={categoryId}
              disabled={typeFilter === "OVERALL" || categoriesQuery.isLoading}
              onChange={(event) => setCategoryId(event.target.value)}
              options={categoryOptions}
            />
            <Select
              label={t("budget.filters.time")}
              value={timeFilter}
              onChange={(event) => setTimeFilter(event.target.value as TimeFilter)}
              options={[
                { value: "ALL", label: t("budget.filters.allTime") },
                { value: "CURRENT", label: t("budget.filters.current") },
                { value: "DATE", label: t("budget.filters.specificDate") },
              ]}
            />
            <Select
              label={t("budget.filters.sort")}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              options={[
                { value: "startDate:desc", label: t("budget.sort.startDesc") },
                { value: "endDate:asc", label: t("budget.sort.endAsc") },
                { value: "amount:desc", label: t("budget.sort.amountDesc") },
                { value: "amount:asc", label: t("budget.sort.amountAsc") },
                { value: "name:asc", label: t("budget.sort.nameAsc") },
                { value: "updatedAt:desc", label: t("budget.sort.updatedDesc") },
              ]}
            />
          </div>

          {timeFilter === "DATE" && (
            <LocalizedDateInput type="date" label={t("budget.filters.activeDate")} value={filterDate} onChange={(event) => setFilterDate(event.target.value)} />
          )}

          <label className="flex cursor-pointer items-center gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
            <input
              type="checkbox"
              checked={includeArchived}
              className="h-4 w-4 accent-clay-primary"
              onChange={(event) => setIncludeArchived(event.target.checked)}
            />
            <span>
              <span className="block font-nunito text-sm font-bold text-clay-text">{t("budget.filters.includeArchived")}</span>
              <span className="clay-caption block">{t("budget.filters.includeArchivedHint")}</span>
            </span>
          </label>

          {isFiltered && <Button variant="ghost" className="self-end px-3 text-sm" onClick={resetFilters}>{t("budget.filters.reset")}</Button>}
        </Card>

        <section aria-labelledby="budget-list-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <h2 id="budget-list-heading" className="clay-title-h2">{t("budget.list")}</h2>
              <p className="clay-caption">{t("common.results", { count: totalItems })}</p>
            </div>
            {budgetsQuery.isFetching && !budgetsQuery.isLoading && <span className="clay-caption animate-pulse">{t("budget.syncing")}</span>}
          </div>

          {budgetsQuery.isLoading && (
            <div className="flex flex-col gap-3" aria-label={t("budget.loading")}>
              <BudgetSkeleton /><BudgetSkeleton /><BudgetSkeleton />
            </div>
          )}

          {budgetsQuery.isError && (
            <Card className="flex flex-col items-center gap-3 py-9 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">!</div>
              <div>
                <h3 className="clay-title-h3">{t("budget.loadFailed")}</h3>
                <p className="clay-caption mt-1">{getErrorMessage(budgetsQuery.error, t("budget.connectionFailed"))}</p>
              </div>
              <Button variant="secondary" className="text-sm" onClick={() => budgetsQuery.refetch()}>{t("common.retry")}</Button>
            </Card>
          )}

          {!budgetsQuery.isLoading && !budgetsQuery.isError && budgets.length === 0 && (
            <Card className="flex flex-col items-center gap-4 py-9 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-clay-lg bg-clay-warning/20 shadow-clay-pressed"><BudgetIcon size={34} /></div>
              <div>
                <h3 className="clay-title-h3">{isFiltered ? t("budget.notFound") : t("budget.empty")}</h3>
                <p className="clay-caption mt-1 max-w-xs">{isFiltered ? t("budget.filteredHint") : t("budget.emptyHint")}</p>
              </div>
              {isFiltered
                ? <Button variant="secondary" className="text-sm" onClick={resetFilters}>{t("budget.filters.reset")}</Button>
                : <Button className="text-sm" onClick={() => setIsCreateOpen(true)}>{t("budget.createFirst")}</Button>}
            </Card>
          )}

          {budgets.map((budget) => (
            <BudgetCard key={budget.id} budget={budget} onClick={() => navigate(`/budgets/${budget.id}`)} />
          ))}

          {totalPages > 1 && (
            <nav className="flex items-center justify-between gap-3 pt-2" aria-label={t("budget.paginationLabel")}>
              <Button variant="secondary" className="px-4 text-sm" disabled={page <= 1 || budgetsQuery.isFetching} onClick={() => setPage((current) => current - 1)}>{t("common.previous")}</Button>
              <span className="font-nunito text-sm font-bold text-clay-text">{t("common.pageOf", { page, total: totalPages })}</span>
              <Button variant="secondary" className="px-4 text-sm" disabled={page >= totalPages || budgetsQuery.isFetching} onClick={() => setPage((current) => current + 1)}>{t("common.next")}</Button>
            </nav>
          )}
        </section>
      </main>

      <BudgetFormModal
        isOpen={isCreateOpen}
        isSubmitting={createMutation.isPending}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />
    </Page>
  );
};

export default BudgetsPage;
