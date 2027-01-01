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
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";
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
  TransactionType,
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
import { formatAmountInput, parseAmountInput } from "@/lib/money-input";
import { analytics, formatAmountBracket } from "@/lib/analytics";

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

  // Hỗ trợ mở trực tiếp giao dịch từ Deep Link Zalo Bot (?screen=transaction-edit&id=...&source=zalo_bot)
  const deepLinkInfo = useMemo(() => {
    if (typeof window === "undefined") return { id: undefined, screen: undefined, isZaloBot: false };
    const searchStr =
      window.location.search ||
      (window.location.hash.includes("?") ? window.location.hash.split("?")[1] : "");
    const params = new URLSearchParams(searchStr);
    const id = params.get("id") || undefined;
    const screen = params.get("screen") || undefined;
    const source = params.get("source") || undefined;
    return {
      id,
      screen,
      isZaloBot: source === "zalo_bot",
    };
  }, []);

  const activeTargetTxId = notificationTransactionId || deepLinkInfo.id;

  // Search & Filter state
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [walletId, setWalletId] = useState(initialWalletId || "");
  const [categoryId, setCategoryId] = useState(initialCategoryId || "");
  const [type, setType] = useState<TransactionType | "">(initialTransactionType || "");
  const [dateFrom, setDateFrom] = useState(initialDateFrom || "");
  const [dateTo, setDateTo] = useState(initialDateTo || "");
  const [spendingScope, setSpendingScope] = useState<"ALL" | "PERSONAL" | "SHARED">("ALL");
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
  const [isSubmittingTx, setIsSubmittingTx] = useState(false);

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

  // Handle Quick Action Hub navigation from Home page
  useEffect(() => {
    if (!location.state || typeof location.state !== "object") return;
    const s = location.state as { action?: string; type?: TransactionType };
    if (s.action === "create") {
      setPrefilledData(s.type ? { type: s.type } : undefined);
      setIsCreateOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    } else if (s.action === "scan") {
      setIsReceiptScannerOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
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
    const q: TransactionQuery = {
      sortBy,
      order,
      page,
      limit: PAGE_SIZE,
    };

    if (deferredSearch) q.search = deferredSearch;
    if (walletId) q.walletId = walletId;
    if (categoryId) q.categoryId = categoryId;
    if (type) q.type = type;
    if (spendingScope && spendingScope !== "ALL") q.spendingScope = spendingScope;

    if (dateFrom) {
      q.dateFrom = dateFrom;
    }
    if (dateTo) {
      q.dateTo = dateTo;
    }

    if (minAmount) q.minAmount = minAmount;
    if (maxAmount) q.maxAmount = maxAmount;

    return q;
  }, [deferredSearch, walletId, categoryId, type, spendingScope, dateFrom, dateTo, minAmount, maxAmount, sortBy, order, page]);

  // Main Transactions Query
  const transactionsQuery = useTransactions(query);
  const targetTransactionQuery = useTransaction(activeTargetTxId || "");

  useEffect(() => {
    const transaction = targetTransactionQuery.data?.data;
    if (!transaction || openedNotificationTransactionRef.current === transaction.id) return;

    openedNotificationTransactionRef.current = transaction.id;
    setSelectedTransaction(transaction);

    if (deepLinkInfo.screen === "transaction-edit" || deepLinkInfo.isZaloBot) {
      setIsEditOpen(true);
    } else {
      setIsDetailOpen(true);
    }
  }, [targetTransactionQuery.data?.data, deepLinkInfo.screen, deepLinkInfo.isZaloBot]);

  useEffect(() => {
    if (!targetTransactionQuery.isError || notifiedDetailErrorRef.current) return;

    notifiedDetailErrorRef.current = true;
    openSnackbar({ type: "error", text: t("transaction.loadFailed") });
  }, [targetTransactionQuery.isError, openSnackbar, t]);

  // Mutations
  const createTxIdempotency = useIdempotencyKey();
  const createMutation = useCreateTransaction({ getIdempotencyKey: createTxIdempotency.getKey });
  const deleteMutation = useDeleteTransaction();

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [deferredSearch, walletId, categoryId, type, dateFrom, dateTo, minAmount, maxAmount, sort]);

  const totalItems = transactionsQuery.data?.meta?.total ?? (transactionsQuery.data?.data?.length || 0);
  const totalPages = transactionsQuery.data?.meta?.totalPages ?? (totalItems > 0 ? 1 : 0);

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

  // Calculate Page Summary Metrics grouped by currency
  const pageSummary = useMemo(() => {
    const list = transactionsQuery.data?.data || [];
    const byCurrency: Record<string, { income: number; expense: number; net: number }> = {};

    list.forEach((tx) => {
      const curr = tx.wallet?.currency || "VND";
      if (!byCurrency[curr]) {
        byCurrency[curr] = { income: 0, expense: 0, net: 0 };
      }
      const amountNum = Number(tx.amount);
      if (tx.type === "INCOME") {
        byCurrency[curr].income += amountNum;
        byCurrency[curr].net += amountNum;
      } else {
        byCurrency[curr].expense += amountNum;
        byCurrency[curr].net -= amountNum;
      }
    });

    const currencies = Object.keys(byCurrency);
    return {
      byCurrency,
      currencies,
      isSingleCurrency: currencies.length <= 1,
      primary: currencies.length > 0
        ? { currency: currencies[0], ...byCurrency[currencies[0]] }
        : { currency: "VND", income: 0, expense: 0, net: 0 },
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

  function flattenTree(nodes: CategoryTreeNode[] = [], depth = 0): FlatCategoryOption[] {
    if (!Array.isArray(nodes)) return [];
    return nodes.flatMap((node) => [
      { category: node, depth },
      ...flattenTree(node?.children || [], depth + 1),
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
  const handleCreate = async (
    input: CreateTransactionInput | UpdateTransactionInput,
    receiptFile: File | null
  ) => {
    if (isSubmittingTx) return;
    setIsSubmittingTx(true);
    try {
      const response = await createMutation.mutateAsync(input as CreateTransactionInput);
      const newTx = response.data;

      // Telemetry: confirmed transaction conversion
      analytics.trackTransactionCreated({
        type: newTx.type,
        currency: newTx.wallet?.currency || "VND",
        has_receipt: Boolean(receiptFile),
        amount_bracket: formatAmountBracket(Number(newTx.amount)),
      });

      if (totalItems === 0) {
        // Telemetry: Primary North Star Activation Conversion
        analytics.trackFirstTransaction({
          type: newTx.type,
          entry_method: receiptFile ? "ocr" : "manual",
        });
      }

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
      createTxIdempotency.resetKey();
      setIsCreateOpen(false);
      setPrefilledData(undefined);
      setPrefilledFile(null);
    } catch (error) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("transaction.createFailed")),
      });
    } finally {
      setIsSubmittingTx(false);
    }
  };

  const handleEdit = async (
    input: CreateTransactionInput | UpdateTransactionInput,
    receiptFile: File | null,
    deleteReceipt: boolean
  ) => {
    if (!selectedTransaction || isSubmittingTx) return;
    const txId = selectedTransaction.id;
    setIsSubmittingTx(true);

    try {
      await transactionService.updateTransaction(txId, input as UpdateTransactionInput);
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
      setIsEditOpen(false);
      setSelectedTransaction(undefined);
    } catch (error) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("transaction.updateFailed")),
      });
    } finally {
      setIsSubmittingTx(false);
    }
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

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-4 pb-16">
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

          {pageSummary.currencies.length <= 1 ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="flex flex-col">
                <span className="clay-caption text-clay-income font-bold">
                  {t("transaction.summary.income")}
                </span>
                <span className="font-baloo text-base font-bold text-clay-income mt-0.5">
                  {transactionsQuery.isLoading ? "..." : formatWalletBalance(pageSummary.primary.income.toString(), pageSummary.primary.currency, intlLocale)}
                </span>
              </div>

              <div className="flex flex-col border-x border-clay-highlight/25 px-1">
                <span className="clay-caption text-clay-expense font-bold">
                  {t("transaction.summary.expense")}
                </span>
                <span className="font-baloo text-base font-bold text-clay-expense mt-0.5">
                  {transactionsQuery.isLoading ? "..." : formatWalletBalance(pageSummary.primary.expense.toString(), pageSummary.primary.currency, intlLocale)}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="clay-caption text-clay-text font-bold">
                  {t("transaction.summary.net")}
                </span>
                <span className={`font-baloo text-base font-bold mt-0.5 ${
                  pageSummary.primary.net >= 0 ? "text-clay-primary" : "text-clay-expense"
                }`}>
                  {transactionsQuery.isLoading ? "..." : formatWalletBalance(pageSummary.primary.net.toString(), pageSummary.primary.currency, intlLocale)}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {pageSummary.currencies.map((curr) => {
                const s = pageSummary.byCurrency[curr];
                return (
                  <div key={curr} className="flex flex-col gap-1 border-t first:border-t-0 border-clay-highlight/25 pt-2 first:pt-0">
                    <div className="flex items-center justify-between">
                      <span className="font-baloo text-xs font-bold px-2 py-0.5 rounded-full bg-clay-primary/10 text-clay-primary">
                        {curr}
                      </span>
                      <span className={`font-baloo text-sm font-bold ${
                        s.net >= 0 ? "text-clay-primary" : "text-clay-expense"
                      }`}>
                        {formatWalletBalance(s.net.toString(), curr, intlLocale)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-center text-xs">
                      <div className="flex justify-between px-1">
                        <span className="clay-caption text-clay-income font-bold">{t("transaction.summary.income")}:</span>
                        <span className="font-baloo font-bold text-clay-income">
                          {formatWalletBalance(s.income.toString(), curr, intlLocale)}
                        </span>
                      </div>
                      <div className="flex justify-between px-1 border-l border-clay-highlight/25">
                        <span className="clay-caption text-clay-expense font-bold">{t("transaction.summary.expense")}:</span>
                        <span className="font-baloo font-bold text-clay-expense">
                          {formatWalletBalance(s.expense.toString(), curr, intlLocale)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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

        {/* Scope Tabs */}
        <div className="grid grid-cols-3 gap-2 p-1.5 rounded-clay bg-clay-surface border border-clay-border/80 shadow-clay-pressed">
          {(
            [
              { key: "ALL", label: t("sharedWallet.scope.allTransactions") },
              { key: "PERSONAL", label: t("sharedWallet.scope.personal") },
              { key: "SHARED", label: t("sharedWallet.scope.shared") },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setSpendingScope(tab.key);
                setPage(1);
              }}
              className={`py-2 text-xs font-nunito font-bold rounded-clay-sm transition-all duration-200 ${
                spendingScope === tab.key
                  ? "bg-clay-primary text-clay-on-primary shadow-clay-raised"
                  : "text-clay-text-muted hover:text-clay-text"
              }`}
            >
              {tab.label}
            </button>
          ))}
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
                  onChange={(e) => setType(e.target.value as TransactionType | "")}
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
            {activeFiltersCount > 0 ? (
              <Button variant="secondary" className="text-sm" onClick={resetFilters}>
                ✕ {t("transaction.clearFilters")}
              </Button>
            ) : (
              <Button
                variant="primary"
                shape="pill"
                className="text-sm gap-2 mt-1 px-5 shadow-clay-hover"
                onClick={() => setIsCreateOpen(true)}
              >
                <PlusIcon size={18} aria-hidden="true" />
                <span>{t("transaction.createFirst") !== "transaction.createFirst" ? t("transaction.createFirst") : "Ghi chép giao dịch đầu tiên"}</span>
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
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setSelectedTransaction(item);
                          setIsDetailOpen(true);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedTransaction(item);
                            setIsDetailOpen(true);
                          }
                        }}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-clay bg-clay-surface p-3.5 border border-clay-highlight/20 shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed focus:outline-none focus:ring-2 focus:ring-clay-primary/40 transition-all duration-200 ease-in-out"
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
                            <p className="clay-caption truncate mt-0.5 flex items-center gap-1.5 flex-wrap">
                              {item.isSharedWallet && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded-full bg-clay-badge-info-bg text-clay-badge-info-text text-[10px] font-bold">
                                  {t("sharedWallet.card.sharedTag")}
                                </span>
                              )}
                              <span>{item.wallet.name}</span>
                              {item.createdBy?.fullName && item.isSharedWallet && (
                                <span className="text-clay-primary font-semibold">· {t("sharedWallet.card.paidBy", { name: item.createdBy.fullName })}</span>
                              )}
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
          onClose={() => setIsReceiptScannerOpen(false)}
          onTransactionPrefill={(prefill, receiptFile) => {
            analytics.trackReceiptScan("completed", { has_file: Boolean(receiptFile) });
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
        isSubmitting={isSubmittingTx}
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
        isSubmitting={isSubmittingTx}
        onClose={() => {
          setIsEditOpen(false);
        }}
        onSubmit={handleEdit}
      />

      {/* Sticky Floating Action Button (CRO: Mobile Thumb-Zone CTA) */}
      <div className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+24px)] right-4 sm:right-6 z-30 flex flex-col items-end gap-2.5">
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          aria-label={t("transaction.create")}
          className="flex h-13 w-13 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-clay-primary text-clay-on-primary shadow-clay-modal hover:scale-105 active:scale-95 active:shadow-clay-pressed transition-[transform,box-shadow] duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-clay-primary/50 touch-manipulation cursor-pointer border-2 border-clay-highlight/60"
        >
          <PlusIcon size={26} aria-hidden="true" />
        </button>
      </div>
    </Page>
  );
};

export default TransactionsPage;
