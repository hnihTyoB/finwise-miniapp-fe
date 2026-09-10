import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Header, Page, useLocation, useNavigate, useSnackbar } from "zmp-ui";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { PermissionGate } from "@/components/shared/PermissionGate";
import { CameraIcon, IconGradients, PlusIcon, TransactionIcon } from "@/components/ui/icons";
import { PERMISSIONS } from "@/common/constants";
import { useI18n } from "@/i18n";
import { formatWalletBalance } from "@/lib/wallet-format";
import { getCategoryDisplayName } from "@/lib/category-format";
import {
  useCreateTransaction,
  useDeleteTransaction,
  useTransaction,
  useTransactions,
  useUpdateTransaction,
  transactionKeys,
} from "@/hooks/use-transactions";
import { useWallets, walletKeys } from "@/hooks/use-wallets";
import { useCategoryTree } from "@/hooks/use-categories";
import { getErrorMessage } from "@/lib/error-message";
import {
  getCategoryIdFilter,
  getDateFromFilter,
  getDateToFilter,
  getTransactionId,
  getTransactionTypeFilter,
  getWalletIdFilter,
  isFromNotifications,
  isFromReports,
} from "@/lib/navigation-state";
import {
  CreateTransactionInput,
  Transaction,
  TransactionQuery,
  TransactionSortField,
  SortOrder,
  UpdateTransactionInput,
} from "@/types/transaction";
import { CategoryTreeNode } from "@/types/category";
import { PrefilledTransactionData, TransactionFormModal } from "./components/TransactionFormModal";
import { TransactionDetailModal } from "./components/TransactionDetailModal";
import { TransactionSkeleton } from "./components/TransactionSkeleton";
import { ReceiptScannerView } from "../ai-assistant/components/ReceiptScannerView";
import { transactionService } from "@/services/transaction.service";
import { addCalendarDays, instantToBusinessDate, todayInBusinessTime } from "@/lib/business-time";

const PAGE_SIZE = 10;

interface TransactionPrefillNavigationState {
  prefill: PrefilledTransactionData;
  receiptFile?: File;
}

interface FlatCategoryOption {
  category: CategoryTreeNode;
  depth: number;
}

function getTransactionPrefillState(state: unknown): TransactionPrefillNavigationState | null {
  if (!state || typeof state !== "object" || !("prefill" in state)) return null;

  const candidate = state as { prefill?: unknown; receiptFile?: unknown };
  if (!candidate.prefill || typeof candidate.prefill !== "object") return null;

  return {
    prefill: candidate.prefill as PrefilledTransactionData,
    receiptFile: candidate.receiptFile instanceof File ? candidate.receiptFile : undefined,
  };
}

const getLocalDateString = (dateInput?: string | Date) => {
  if (!dateInput) return todayInBusinessTime();
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) return dateInput;
  return instantToBusinessDate(dateInput);
};

function getNumberSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  return {
    group: parts.find((part) => part.type === "group")?.value || ",",
    decimal: parts.find((part) => part.type === "decimal")?.value || ".",
  };
}

function formatAmountInput(value: string, locale: string): string {
  if (!value) {
    return value;
  }

  const [integerPart, decimalPart] = value.split(".");
  const { group, decimal } = getNumberSeparators(locale);
  const groupedInteger = (integerPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, group);

  return `${groupedInteger}${decimalPart !== undefined ? `${decimal}${decimalPart}` : ""}`;
}

function parseAmountInput(value: string, locale: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return "";
  }

  const { group, decimal } = getNumberSeparators(locale);
  const unsignedValue = trimmedValue;
  let integerDisplay = unsignedValue;
  let decimalDisplay: string | undefined;

  if (unsignedValue.includes(decimal)) {
    const localeNormalized = unsignedValue.split(group).join("");
    [integerDisplay, decimalDisplay] = localeNormalized.split(decimal, 2);
  } else if (/^\d+[.,]\d{0,2}$/.test(unsignedValue)) {
    const separatorIndex = Math.max(unsignedValue.lastIndexOf("."), unsignedValue.lastIndexOf(","));
    integerDisplay = unsignedValue.slice(0, separatorIndex);
    decimalDisplay = unsignedValue.slice(separatorIndex + 1);
  } else {
    integerDisplay = unsignedValue.split(group).join("");
  }

  const integerDigits = integerDisplay.replace(/\D/g, "").slice(0, 16);
  const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, "") || "0";
  const decimalDigits = decimalDisplay?.replace(/\D/g, "").slice(0, 2);

  return `${normalizedInteger}${decimalDisplay !== undefined ? `.${decimalDigits}` : ""}`;
}

const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { openSnackbar } = useSnackbar();
  const { t, intlLocale, formatDate } = useI18n();
  const initialTransactionType = getTransactionTypeFilter(location.state);
  const initialCategoryId = getCategoryIdFilter(location.state);
  const initialDateFrom = getDateFromFilter(location.state);
  const initialDateTo = getDateToFilter(location.state);
  const initialWalletId = getWalletIdFilter(location.state);
  const notificationTransactionId = getTransactionId(location.state);
  const openedNotificationTransactionRef = useRef<string>();
  const notifiedDetailErrorRef = useRef(false);

  // Search & Filter state
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [walletId, setWalletId] = useState(initialWalletId || "");
  const [categoryId, setCategoryId] = useState(initialCategoryId || "");
  const [type, setType] = useState(initialTransactionType || "");
  const [dateFrom, setDateFrom] = useState(initialDateFrom || "");
  const [dateTo, setDateTo] = useState(initialDateTo || "");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [sort, setSort] = useState("date:desc");
  const [page, setPage] = useState(1);

  // Filter Panel Visibility
  const [isFilterExpanded, setIsFilterExpanded] = useState(
    Boolean(initialTransactionType || initialCategoryId || initialDateFrom || initialDateTo || initialWalletId)
  );

  // Sync filter state when arriving from Reports
  useEffect(() => {
    if (!isFromReports(location.state)) return;
    const reportType = getTransactionTypeFilter(location.state);
    const reportCategory = getCategoryIdFilter(location.state);
    const reportDateFrom = getDateFromFilter(location.state);
    const reportDateTo = getDateToFilter(location.state);
    const reportWallet = getWalletIdFilter(location.state);

    if (reportType !== undefined) setType(reportType);
    if (reportCategory !== undefined) setCategoryId(reportCategory);
    if (reportDateFrom !== undefined) setDateFrom(reportDateFrom);
    if (reportDateTo !== undefined) setDateTo(reportDateTo);
    if (reportWallet !== undefined) setWalletId(reportWallet);
    if (reportType || reportCategory || reportDateFrom || reportDateTo || reportWallet) {
      setIsFilterExpanded(true);
    }
    setPage(1);
  }, [location.state]);

  // Modals Visibility
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isReceiptScannerOpen, setIsReceiptScannerOpen] = useState(false);

  // Selected transactions
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | undefined>(undefined);

  // Prefilled state from OCR / AI Assistant
  const [prefilledData, setPrefilledData] = useState<PrefilledTransactionData | undefined>(undefined);
  const [prefilledFile, setPrefilledFile] = useState<File | null>(null);

  useEffect(() => {
    const prefillState = getTransactionPrefillState(location.state);
    if (!prefillState) return;

    setPrefilledData(prefillState.prefill);
    setPrefilledFile(prefillState.receiptFile || null);
    setIsCreateOpen(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  // Options for filter selects
  const walletsQuery = useWallets({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });

  const categoriesQuery = useCategoryTree({
    source: "ALL",
    includeArchived: false,
  });

  const [sortBy, order] = sort.split(":") as [TransactionSortField, SortOrder];

  const query = useMemo<TransactionQuery>(() => {
    const q: any = {
      sortBy,
      order,
      page,
      limit: PAGE_SIZE,
    };

    if (deferredSearch) q.search = deferredSearch;
    if (walletId) q.walletId = walletId;
    if (categoryId) q.categoryId = categoryId;
    if (type) q.type = type;

    if (dateFrom) {
      q.dateFrom = dateFrom;
    }
    if (dateTo) {
      q.dateTo = dateTo;
    }

    if (minAmount) q.minAmount = minAmount;
    if (maxAmount) q.maxAmount = maxAmount;

    return q;
  }, [deferredSearch, walletId, categoryId, type, dateFrom, dateTo, minAmount, maxAmount, sortBy, order, page]);

  // Main Transactions Query
  const transactionsQuery = useTransactions(query);
  const notificationTransactionQuery = useTransaction(notificationTransactionId || "");

  useEffect(() => {
    const transaction = notificationTransactionQuery.data?.data;
    if (!transaction || openedNotificationTransactionRef.current === transaction.id) return;

    openedNotificationTransactionRef.current = transaction.id;
    setSelectedTransaction(transaction);
    setIsDetailOpen(true);
  }, [notificationTransactionQuery.data?.data]);

  useEffect(() => {
    if (!notificationTransactionQuery.isError || notifiedDetailErrorRef.current) return;

    notifiedDetailErrorRef.current = true;
    openSnackbar({ type: "error", text: t("transaction.loadFailed") });
  }, [notificationTransactionQuery.isError, openSnackbar, t]);

  // Mutations
  const createMutation = useCreateTransaction();
  const deleteMutation = useDeleteTransaction();

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [deferredSearch, walletId, categoryId, type, dateFrom, dateTo, minAmount, maxAmount, sort]);

  const totalItems = transactionsQuery.data?.meta.total || 0;
  const totalPages = transactionsQuery.data?.meta.totalPages || 0;

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // Group transactions by date
  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    const list = transactionsQuery.data?.data || [];
    list.forEach((item) => {
      const localDateStr = getLocalDateString(item.date);
      if (!groups[localDateStr]) {
        groups[localDateStr] = [];
      }
      groups[localDateStr].push(item);
    });
    return groups;
  }, [transactionsQuery.data?.data]);

  // Sorted date keys
  const sortedDateKeys = useMemo(() => {
    return Object.keys(groupedTransactions).sort((a, b) => {
      // Sort dates according to overall query sort order
      return order === "desc"
        ? b.localeCompare(a)
        : a.localeCompare(b);
    });
  }, [groupedTransactions, order]);

  // Calculate Page Summary Metrics
  const pageSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    const list = transactionsQuery.data?.data || [];
    let activeCurrency = "VND";

    list.forEach((tx) => {
      const amountNum = Number(tx.amount);
      if (tx.wallet?.currency) {
        activeCurrency = tx.wallet.currency;
      }
      if (tx.type === "INCOME") {
        income += amountNum;
      } else {
        expense += amountNum;
      }
    });

    return {
      income: income.toString(),
      expense: expense.toString(),
      net: (income - expense).toString(),
      currency: activeCurrency,
    };
  }, [transactionsQuery.data?.data]);

  // Generate localized group header
  const getGroupHeaderLabel = (dateStr: string) => {
    const todayStr = todayInBusinessTime();
    const yesterdayStr = addCalendarDays(todayStr, -1);

    if (dateStr === todayStr) {
      return t("transaction.today");
    }
    if (dateStr === yesterdayStr) {
      return t("transaction.yesterday");
    }

    try {
      return formatDate(`${dateStr}T00:00:00Z`, {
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

  // Build select option arrays
  const sortOptions = useMemo(() => [
    { value: "date:desc", label: t("transaction.sortOptions.dateDesc") },
    { value: "date:asc", label: t("transaction.sortOptions.dateAsc") },
    { value: "amount:desc", label: t("transaction.sortOptions.amountDesc") },
    { value: "amount:asc", label: t("transaction.sortOptions.amountAsc") },
    { value: "createdAt:desc", label: t("transaction.sortOptions.createdAtDesc") },
  ], [t]);

  const walletFilterOptions = useMemo(() => {
    const list = walletsQuery.data?.data || [];
    return [
      { value: "", label: t("transaction.allWallets") },
      ...list.filter((w) => !w.isArchived).map((w) => ({
        value: w.id,
        label: `${w.name} (${w.currency})`,
      })),
    ];
  }, [walletsQuery.data?.data, t]);

  const categoryFilterOptions = useMemo(() => {
    const tree = categoriesQuery.data?.data || [];
    const flat = flattenTree(tree);
    return [
      { value: "", label: t("transaction.allCategories") },
      ...flat.filter(({ category: item }) => !item.isArchived).map(({ category: item, depth }) => ({
        value: item.id,
        label: `${"— ".repeat(Math.min(depth, 3))}${getCategoryDisplayName(item, t)}`,
      })),
    ];
  }, [categoriesQuery.data?.data, t]);

  function flattenTree(nodes: CategoryTreeNode[], depth = 0): FlatCategoryOption[] {
    return nodes.flatMap((node) => [
      { category: node, depth },
      ...flattenTree(node.children, depth + 1),
    ]);
  }

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (walletId) count++;
    if (categoryId) count++;
    if (type) count++;
    if (dateFrom) count++;
    if (dateTo) count++;
    if (minAmount) count++;
    if (maxAmount) count++;
    return count;
  }, [walletId, categoryId, type, dateFrom, dateTo, minAmount, maxAmount]);

  const resetFilters = () => {
    setSearch("");
    setWalletId("");
    setCategoryId("");
    setType("");
    setDateFrom("");
    setDateTo("");
    setMinAmount("");
    setMaxAmount("");
    setSort("date:desc");
  };

  // CRUD handlers
  const handleCreate = (
    input: CreateTransactionInput | UpdateTransactionInput,
    receiptFile: File | null
  ) => {
    createMutation.mutate(input as CreateTransactionInput, {
      onSuccess: async (response) => {
        const newTx = response.data;
        if (receiptFile) {
          try {
            await transactionService.uploadReceipt(newTx.id, receiptFile);
            await queryClient.invalidateQueries({ queryKey: transactionKeys.all });
            openSnackbar({ type: "success", text: t("transaction.createSuccess") });
          } catch (uploadError) {
            openSnackbar({
              type: "warning",
              text: `${t("transaction.createSuccess")} ${t("transaction.receiptUploadFailed")}`,
            });
          }
        } else {
          openSnackbar({ type: "success", text: t("transaction.createSuccess") });
        }
        setIsCreateOpen(false);
        setPrefilledData(undefined);
        setPrefilledFile(null);
      },
      onError: (error) => {
        openSnackbar({
          type: "error",
          text: getErrorMessage(error, t("transaction.createFailed")),
        });
      },
    });
  };

  const handleEdit = (
    input: CreateTransactionInput | UpdateTransactionInput,
    receiptFile: File | null,
    deleteReceipt: boolean
  ) => {
    if (!selectedTransaction) return;
    const txId = selectedTransaction.id;

    transactionService.updateTransaction(txId, input as UpdateTransactionInput)
      .then(async (response) => {
        try {
          if (deleteReceipt && selectedTransaction.receiptUrl) {
            await transactionService.deleteReceipt(txId);
          }
          if (receiptFile) {
            await transactionService.uploadReceipt(txId, receiptFile);
          }
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
            queryClient.invalidateQueries({ queryKey: walletKeys.all }),
          ]);
          openSnackbar({ type: "success", text: t("transaction.updateSuccess") });
        } catch (uploadError) {
          openSnackbar({
            type: "warning",
            text: `${t("transaction.updateSuccess")} ${t("transaction.receiptUploadFailed")}`,
          });
        }
        setIsEditOpen(false);
        setIsDetailOpen(false);
        setSelectedTransaction(undefined);
      })
      .catch((error) => {
        openSnackbar({
          type: "error",
          text: getErrorMessage(error, t("transaction.updateFailed")),
        });
      });
  };

  const handleDelete = () => {
    if (!selectedTransaction) return;
    const txId = selectedTransaction.id;

    deleteMutation.mutate(txId, {
      onSuccess: () => {
        openSnackbar({ type: "success", text: t("transaction.deleteSuccess") });
        setIsDetailOpen(false);
        setSelectedTransaction(undefined);
      },
      onError: (error) => {
        openSnackbar({
          type: "error",
          text: getErrorMessage(error, t("transaction.deleteFailed")),
        });
      },
    });
  };

  return (
    <Page className="page">
      <Header
        title={t("transaction.header")}
        showBackIcon
        onBackClick={() => isFromNotifications(location.state) || isFromReports(location.state) ? navigate(-1) : navigate("/")}
      />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-4 pb-16 px-4">
        {/* Statistics Summary Card */}
        <Card className="p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-clay-highlight/25 pb-2">
            <span className="font-baloo text-sm font-bold text-clay-text">
              {t("transaction.summary.title")}
            </span>
            <span className="clay-caption">
              {transactionsQuery.isFetching ? t("category.syncing") : t("common.results", { count: totalItems })}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="flex flex-col">
              <span className="clay-caption text-clay-income font-bold">
                {t("transaction.summary.income")}
              </span>
              <span className="font-baloo text-base font-bold text-clay-income mt-0.5">
                {transactionsQuery.isLoading ? "..." : formatWalletBalance(pageSummary.income, pageSummary.currency, intlLocale)}
              </span>
            </div>

            <div className="flex flex-col border-x border-clay-highlight/25 px-1">
              <span className="clay-caption text-clay-expense font-bold">
                {t("transaction.summary.expense")}
              </span>
              <span className="font-baloo text-base font-bold text-clay-expense mt-0.5">
                {transactionsQuery.isLoading ? "..." : formatWalletBalance(pageSummary.expense, pageSummary.currency, intlLocale)}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="clay-caption text-clay-text font-bold">
                {t("transaction.summary.net")}
              </span>
              <span className={`font-baloo text-base font-bold mt-0.5 ${
                Number(pageSummary.net) >= 0 ? "text-clay-primary" : "text-clay-expense"
              }`}>
                {transactionsQuery.isLoading ? "..." : formatWalletBalance(pageSummary.net, pageSummary.currency, intlLocale)}
              </span>
            </div>
          </div>
        </Card>

        {/* Title area & Create button */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="clay-title-h2">{t("document.transactions")}</h1>
            <p className="clay-caption">{t("common.results", { count: totalItems })}</p>
          </div>
          <div className="flex w-full gap-4 py-2 sm:w-auto">
            <PermissionGate permission={PERMISSIONS.AI_ASSISTANT_USE}>
              <Button
                variant="secondary"
                shape="pill"
                className="flex-1 gap-2 px-4 text-sm sm:flex-none"
                onClick={() => setIsReceiptScannerOpen(true)}
              >
                <CameraIcon size={18} /> {t("transaction.scanReceipt")}
              </Button>
            </PermissionGate>
            <Button
              shape="pill"
              className="flex-1 gap-2 px-4 text-sm sm:flex-none"
              onClick={() => setIsCreateOpen(true)}
            >
              <PlusIcon size={18} /> {t("transaction.create")}
            </Button>
          </div>
        </div>

        {/* Search and Filters panel */}
        <Card className="flex flex-col gap-3 p-4">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-clay-text-muted">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
            </span>
            <Input
              aria-label={t("category.searchLabel")}
              placeholder={t("transaction.filterSearchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-11"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              className="flex items-center gap-1.5 font-nunito text-xs font-bold text-clay-primary hover:underline"
              onClick={() => setIsFilterExpanded(!isFilterExpanded)}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`transition-all duration-200 ${isFilterExpanded ? "rotate-180" : ""}`}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
              {t("transaction.filterTitle")}{" "}
              {activeFiltersCount > 0 && `(${activeFiltersCount})`}
            </button>

            {activeFiltersCount > 0 && (
              <button
                type="button"
                className="font-nunito text-xs font-bold text-clay-expense hover:underline"
                onClick={resetFilters}
              >
                ✕ {t("transaction.resetFilters")}
              </button>
            )}
          </div>

          {/* Advanced Filter Inputs Container */}
          {isFilterExpanded && (
            <div className="flex flex-col gap-3 border-t border-clay-highlight/20 pt-3 transition-all duration-200">
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label={t("transaction.filterWallet")}
                  options={walletFilterOptions}
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                />

                <Select
                  label={t("transaction.filterCategory")}
                  options={categoryFilterOptions}
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Select
                  label={t("transaction.filterType")}
                  options={[
                    { value: "", label: t("transaction.allTypes") },
                    { value: "INCOME", label: t("category.type.income") },
                    { value: "EXPENSE", label: t("category.type.expense") },
                  ]}
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                />

                <Select
                  label={t("transaction.sortBy")}
                  options={sortOptions}
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <LocalizedDateInput
                  label={t("transaction.filterDateFrom")}
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
                <LocalizedDateInput
                  label={t("transaction.filterDateTo")}
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={t("transaction.filterMinAmount")}
                  inputMode="decimal"
                  placeholder={t("transaction.amountPlaceholder")}
                  className="tabular-nums"
                  value={formatAmountInput(minAmount, intlLocale)}
                  onChange={(e) => setMinAmount(parseAmountInput(e.target.value, intlLocale))}
                />
                <Input
                  label={t("transaction.filterMaxAmount")}
                  inputMode="decimal"
                  placeholder={t("transaction.amountPlaceholder")}
                  className="tabular-nums"
                  value={formatAmountInput(maxAmount, intlLocale)}
                  onChange={(e) => setMaxAmount(parseAmountInput(e.target.value, intlLocale))}
                />
              </div>
            </div>
          )}
        </Card>

        {/* Loading skeleton state */}
        {transactionsQuery.isLoading && (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 4 }, (_, idx) => (
              <TransactionSkeleton key={idx} />
            ))}
          </div>
        )}

        {/* Error state */}
        {transactionsQuery.isError && (
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 text-clay-expense shadow-clay-pressed">
              !
            </div>
            <div>
              <h2 className="clay-title-h3">{t("transaction.loadFailed")}</h2>
              <p className="clay-caption mt-1">
                {getErrorMessage(transactionsQuery.error, t("category.connectionFailed"))}
              </p>
            </div>
            <Button
              variant="secondary"
              className="text-sm"
              onClick={() => transactionsQuery.refetch()}
            >
              {t("common.retry")}
            </Button>
          </Card>
        )}

        {/* Empty state */}
        {!transactionsQuery.isLoading && !transactionsQuery.isError && sortedDateKeys.length === 0 && (
          <Card className="flex flex-col items-center gap-3 py-9 text-center">
            <div className="rounded-clay-lg bg-clay-info/15 p-4 shadow-clay-pressed">
              <TransactionIcon size={42} />
            </div>
            <div>
              <h2 className="clay-title-h3">{t("transaction.empty")}</h2>
              <p className="clay-caption mt-1">{t("transaction.emptyHint")}</p>
            </div>
            {activeFiltersCount > 0 && (
              <Button variant="secondary" className="text-sm" onClick={resetFilters}>
                ✕ {t("transaction.clearFilters")}
              </Button>
            )}
          </Card>
        )}

        {/* List of chronological grouped transactions */}
        {!transactionsQuery.isLoading && !transactionsQuery.isError && sortedDateKeys.length > 0 && (
          <div className="flex flex-col gap-4">
            {sortedDateKeys.map((dateKey) => (
              <div key={dateKey} className="flex flex-col gap-2">
                <div className="sticky top-[52px] z-10 -mx-4 bg-clay-bg/90 px-4 py-1.5 backdrop-blur-md">
                  <span className="font-baloo text-xs font-bold text-clay-text-muted">
                    {getGroupHeaderLabel(dateKey)}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {groupedTransactions[dateKey].map((item) => {
                    const isTxIncome = item.type === "INCOME";
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setSelectedTransaction(item);
                          setIsDetailOpen(true);
                        }}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-clay bg-clay-surface p-3.5 border border-clay-highlight/20 shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed transition-all duration-200 ease-in-out"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <CategoryArtwork
                            icon={item.category.icon}
                            color={item.category.color}
                            size="sm"
                          />
                          <div className="flex-1 min-w-0">
                            <h3 className="font-nunito text-sm font-bold text-clay-text truncate">
                              {item.description || getCategoryDisplayName(item.category, t)}
                            </h3>
                            <p className="clay-caption truncate mt-0.5">
                              {item.wallet.name}
                              {item.location && ` · ${item.location}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {item.receiptUrl && (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              className="text-clay-primary/65"
                            >
                              <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                            </svg>
                          )}
                          <span
                            className={`font-baloo text-sm font-bold ${
                              isTxIncome ? "text-clay-income" : "text-clay-expense"
                            }`}
                          >
                            {isTxIncome ? "+" : "-"}
                            {formatWalletBalance(item.amount, item.wallet.currency, intlLocale)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination indicators */}
        {!transactionsQuery.isLoading && !transactionsQuery.isError && totalPages > 1 && (
          <div className="flex items-center justify-between gap-4 mt-4 border-t border-clay-highlight/15 pt-4">
            <Button
              variant="secondary"
              className="text-xs px-3 py-1.5"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← {t("common.previous")}
            </Button>
            <span className="font-nunito text-xs font-bold text-clay-text-muted">
              {t("common.pageOf", { page, total: totalPages })}
            </span>
            <Button
              variant="secondary"
              className="text-xs px-3 py-1.5"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              {t("common.next")} →
            </Button>
          </div>
        )}
      </main>

      <Modal
        isOpen={isReceiptScannerOpen}
        onClose={() => setIsReceiptScannerOpen(false)}
        title={t("ai.ocr.title")}
      >
        <ReceiptScannerView
          onTransactionPrefill={(prefill, receiptFile) => {
            setIsReceiptScannerOpen(false);
            setPrefilledData(prefill);
            setPrefilledFile(receiptFile);
            setIsCreateOpen(true);
          }}
        />
      </Modal>

      {/* Transaction Details Modal */}
      <TransactionDetailModal
        isOpen={isDetailOpen}
        transaction={selectedTransaction}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedTransaction(undefined);
        }}
        onEdit={() => {
          setIsEditOpen(true);
        }}
        onDelete={handleDelete}
      />

      {/* Create Transaction Modal */}
      <TransactionFormModal
        isOpen={isCreateOpen}
        initialValues={prefilledData}
        initialReceiptFile={prefilledFile}
        isSubmitting={createMutation.isPending}
        onClose={() => {
          setIsCreateOpen(false);
          setPrefilledData(undefined);
          setPrefilledFile(null);
        }}
        onSubmit={handleCreate}
      />

      {/* Edit Transaction Modal */}
      <TransactionFormModal
        isOpen={isEditOpen}
        transaction={selectedTransaction}
        isSubmitting={false} // Loading handled via detail triggers
        onClose={() => {
          setIsEditOpen(false);
        }}
        onSubmit={handleEdit}
      />
    </Page>
  );
};

export default TransactionsPage;
