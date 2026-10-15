import React, { useDeferredValue, useMemo, useState } from "react";
import { Header, Page, useLocation, useNavigate, useSnackbar } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { IconGradients, PlusIcon } from "@/components/ui/icons";
import {
  useArchiveCategory,
  useCategoryTree,
  useCreateCategory,
  useRestoreCategory,
  useUpdateCategory,
} from "@/hooks/use-categories";
import { TranslationFunction, useI18n } from "@/i18n";
import { getCategoryDisplayName, normalizeCategorySearch } from "@/lib/category-format";
import { getErrorMessage } from "@/lib/error-message";
import { isFromReports } from "@/lib/navigation-state";
import {
  Category,
  CategoryInput,
  CategorySortField,
  CategorySortOrder,
  CategorySource,
  CategoryTreeNode,
  TransactionType,
} from "@/types/category";
import { CategoryFormModal } from "./components/CategoryFormModal";
import { CategorySkeleton } from "./components/CategorySkeleton";
import { CategoryTree } from "./components/CategoryTree";

type TypeFilter = "ALL" | TransactionType;
type ConfirmAction = { type: "archive" | "restore"; category: Category } | null;

function sortTree(
  nodes: CategoryTreeNode[],
  sortBy: CategorySortField,
  order: CategorySortOrder,
  locale: string,
  t: TranslationFunction,
): CategoryTreeNode[] {
  const direction = order === "asc" ? 1 : -1;
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const compare = (left: CategoryTreeNode, right: CategoryTreeNode) => {
    if (sortBy === "name") {
      return collator.compare(
        getCategoryDisplayName(left, t),
        getCategoryDisplayName(right, t),
      ) * direction;
    }
    return (new Date(left[sortBy]).getTime() - new Date(right[sortBy]).getTime()) * direction;
  };

  return (nodes || [])
    .map((node) => ({ ...node, children: sortTree(node.children || [], sortBy, order, locale, t) }))
    .sort(compare);
}

function filterTree(
  nodes: CategoryTreeNode[],
  search: string,
  locale: string,
  t: TranslationFunction,
): CategoryTreeNode[] {
  const normalizedSearch = normalizeCategorySearch(search, locale);
  if (!normalizedSearch) return nodes || [];

  return (nodes || []).reduce<CategoryTreeNode[]>((matches, node) => {
    const children = filterTree(node.children || [], search, locale, t);
    const localizedName = normalizeCategorySearch(getCategoryDisplayName(node, t), locale);
    const apiName = normalizeCategorySearch(node.name, locale);

    if (localizedName.includes(normalizedSearch) || apiName.includes(normalizedSearch) || children.length > 0) {
      matches.push({ ...node, children });
    }

    return matches;
  }, []);
}

function flattenTree(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  return (nodes || []).flatMap((node) => [node, ...flattenTree(node.children || [])]);
}

const CategoriesPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const { intlLocale, t } = useI18n();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [source, setSource] = useState<CategorySource>("ALL");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sort, setSort] = useState("name:asc");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | undefined>();
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);

  const [sortBy, order] = sort.split(":") as [CategorySortField, CategorySortOrder];
  const treeQuery = useMemo(() => ({
    ...(typeFilter !== "ALL" ? { type: typeFilter } : {}),
    source,
    includeArchived,
  }), [includeArchived, source, typeFilter]);
  const parentTreeQuery = useMemo(() => ({ source: "ALL" as const, includeArchived: false }), []);

  const categoriesQuery = useCategoryTree(treeQuery);
  const parentCategoriesQuery = useCategoryTree(parentTreeQuery);
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const archiveMutation = useArchiveCategory();
  const restoreMutation = useRestoreCategory();

  const localizedTree = useMemo(
    () => filterTree(categoriesQuery.data?.data || [], deferredSearch, intlLocale, t),
    [categoriesQuery.data?.data, deferredSearch, intlLocale, t],
  );
  const sortedTree = useMemo(
    () => sortTree(localizedTree, sortBy, order, intlLocale, t),
    [intlLocale, localizedTree, order, sortBy, t],
  );
  const visibleCategories = useMemo(() => flattenTree(sortedTree), [sortedTree]);
  const visibleIncome = visibleCategories.filter((category) => category.type === "INCOME").length;
  const visibleExpense = visibleCategories.filter((category) => category.type === "EXPENSE").length;

  const showError = (error: unknown, fallback: string) => {
    openSnackbar({ type: "error", text: getErrorMessage(error, fallback) });
  };

  const handleCreate = (input: CategoryInput) => {
    createMutation.mutate(input, {
      onSuccess: () => {
        setIsCreateOpen(false);
        openSnackbar({ type: "success", text: t("category.createSuccess") });
      },
      onError: (error) => showError(error, t("category.createFailed")),
    });
  };

  const handleUpdate = (input: CategoryInput) => {
    if (!editingCategory) return;
    updateMutation.mutate({ id: editingCategory.id, input }, {
      onSuccess: () => {
        setEditingCategory(undefined);
        openSnackbar({ type: "success", text: t("category.updateSuccess") });
      },
      onError: (error) => showError(error, t("category.updateFailed")),
    });
  };

  const handleConfirmedAction = () => {
    if (!confirmAction) return;
    const mutation = confirmAction.type === "archive" ? archiveMutation : restoreMutation;
    const successKey = confirmAction.type === "archive" ? "category.archiveSuccess" : "category.restoreSuccess";
    const errorKey = confirmAction.type === "archive" ? "category.archiveFailed" : "category.restoreFailed";

    mutation.mutate(confirmAction.category.id, {
      onSuccess: () => {
        setConfirmAction(null);
        openSnackbar({ type: "success", text: t(successKey) });
      },
      onError: (error) => showError(error, t(errorKey)),
    });
  };

  const isActionPending = archiveMutation.isPending || restoreMutation.isPending;
  const isFiltered = Boolean(deferredSearch) || typeFilter !== "ALL" || source !== "ALL" || includeArchived;

  return (
    <Page className="page">
      <Header title={t("category.header")} showBackIcon onBackClick={() => isFromReports(location.state) ? navigate(-1) : navigate("/")} />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        <Card className="relative overflow-hidden !bg-clay-primary-dark p-5 !text-clay-on-primary">
          <div className="absolute -right-7 -top-8 h-28 w-28 rounded-full bg-clay-on-primary/10" />
          <div className="absolute -bottom-10 left-20 h-24 w-24 rounded-full bg-clay-on-primary/10" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="font-nunito text-sm font-bold text-clay-on-primary">{t("category.overview")}</p>
              <p className="mt-1 font-baloo text-3xl font-bold text-clay-on-primary">
                {categoriesQuery.isLoading ? "—" : visibleCategories.length}
              </p>
              <p className="font-nunito text-xs font-semibold text-clay-on-primary/80">{t("category.visibleCount")}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded-full bg-clay-income px-3 py-1 text-clay-on-status">{t("category.incomeCount", { count: visibleIncome })}</span>
                <span className="rounded-full bg-clay-expense px-3 py-1 text-clay-on-status">{t("category.expenseCount", { count: visibleExpense })}</span>
              </div>
            </div>
            <Button
              variant="secondary"
              className="relative gap-1 px-4 py-2 text-sm"
              onClick={() => setIsCreateOpen(true)}
            >
              <PlusIcon size={17} /> {t("category.create")}
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-4">
          <Tabs
            activeTab={typeFilter}
            onChange={(key) => setTypeFilter(key as TypeFilter)}
            tabs={[
              { key: "ALL", label: t("category.type.all") },
              { key: "EXPENSE", label: t("category.type.expense") },
              { key: "INCOME", label: t("category.type.income") },
            ]}
          />

          <Input
            label={t("category.searchLabel")}
            value={search}
            maxLength={100}
            placeholder={t("category.searchPlaceholder")}
            onChange={(event) => setSearch(event.target.value)}
            endAdornment={(
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
              </svg>
            )}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label={t("category.sourceLabel")}
              value={source}
              onChange={(event) => setSource(event.target.value as CategorySource)}
              options={[
                { value: "ALL", label: t("category.source.all") },
                { value: "USER", label: t("category.source.user") },
                { value: "SYSTEM", label: t("category.source.system") },
              ]}
            />
            <Select
              label={t("category.sortLabel")}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              options={[
                { value: "name:asc", label: t("category.sort.nameAsc") },
                { value: "name:desc", label: t("category.sort.nameDesc") },
                { value: "createdAt:desc", label: t("category.sort.createdDesc") },
                { value: "updatedAt:desc", label: t("category.sort.updatedDesc") },
              ]}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
            <input
              type="checkbox"
              checked={includeArchived}
              className="h-4 w-4 accent-clay-primary"
              onChange={(event) => setIncludeArchived(event.target.checked)}
            />
            <span>
              <span className="block font-nunito text-sm font-bold text-clay-text">{t("category.includeArchived")}</span>
              <span className="clay-caption block">{t("category.includeArchivedHint")}</span>
            </span>
          </label>
        </Card>

        <section aria-labelledby="category-tree-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <h2 id="category-tree-heading" className="clay-title-h2">{t("category.treeTitle")}</h2>
              <p className="clay-caption">{t("common.results", { count: visibleCategories.length })}</p>
            </div>
            {categoriesQuery.isFetching && !categoriesQuery.isLoading && (
              <span className="clay-caption animate-pulse">{t("category.syncing")}</span>
            )}
          </div>

          {categoriesQuery.isLoading && (
            <div className="flex flex-col gap-3" aria-label={t("category.loadingList")}>
              <CategorySkeleton />
              <CategorySkeleton nested />
              <CategorySkeleton />
            </div>
          )}

          {categoriesQuery.isError && (
            <Card className="flex flex-col items-center gap-3 py-9 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">!</div>
              <div>
                <h3 className="clay-title-h3">{t("category.loadFailed")}</h3>
                <p className="clay-caption mt-1">{t("category.connectionFailed")}</p>
              </div>
              <Button variant="secondary" className="text-sm" onClick={() => categoriesQuery.refetch()}>{t("common.retry")}</Button>
            </Card>
          )}

          {!categoriesQuery.isLoading && !categoriesQuery.isError && sortedTree.length === 0 && (
            <Card className="flex flex-col items-center gap-4 py-9 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-clay-lg bg-clay-primary/15 text-clay-primary shadow-clay-pressed">
                <PlusIcon size={28} />
              </div>
              <div>
                <h3 className="clay-title-h3">{isFiltered ? t("category.notFound") : t("category.empty")}</h3>
                <p className="clay-caption mt-1 max-w-xs">{isFiltered ? t("category.searchHint") : t("category.emptyHint")}</p>
              </div>
              {!isFiltered && <Button className="text-sm" onClick={() => setIsCreateOpen(true)}>{t("category.createFirst")}</Button>}
            </Card>
          )}

          {sortedTree.length > 0 && (
            <CategoryTree
              nodes={sortedTree}
              expandAll={Boolean(deferredSearch)}
              onEdit={setEditingCategory}
              onArchive={(category) => setConfirmAction({ type: "archive", category })}
              onRestore={(category) => setConfirmAction({ type: "restore", category })}
            />
          )}
        </section>
      </main>

      <CategoryFormModal
        isOpen={isCreateOpen}
        categoryTree={parentCategoriesQuery.data?.data || []}
        isSubmitting={createMutation.isPending}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />

      <CategoryFormModal
        isOpen={Boolean(editingCategory)}
        category={editingCategory}
        categoryTree={parentCategoriesQuery.data?.data || []}
        isSubmitting={updateMutation.isPending}
        onClose={() => setEditingCategory(undefined)}
        onSubmit={handleUpdate}
      />

      <Modal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.type === "archive" ? t("category.archiveTitle") : t("category.restoreTitle")}
        footer={(
          <>
            <Button variant="ghost" className="px-4 text-sm" disabled={isActionPending} onClick={() => setConfirmAction(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              className={`px-4 text-sm ${confirmAction?.type === "archive" ? "bg-clay-expense" : ""}`}
              disabled={isActionPending}
              onClick={handleConfirmedAction}
            >
              {isActionPending
                ? t("common.processing")
                : confirmAction?.type === "archive"
                  ? t("category.archiveConfirm")
                  : t("category.restoreConfirm")}
            </Button>
          </>
        )}
      >
        <p className="clay-body text-sm">
          {confirmAction?.type === "archive"
            ? t("category.archiveDescription", { name: confirmAction.category.name })
            : t("category.restoreDescription", { name: confirmAction?.category.name || "" })}
        </p>
      </Modal>
    </Page>
  );
};

export default CategoriesPage;
