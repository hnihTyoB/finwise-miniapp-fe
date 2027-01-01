import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Header, Page, useNavigate, useSnackbar } from "zmp-ui";
import { WalletArtwork } from "@/components/shared/WalletArtwork";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Select } from "@/components/ui/Select";
import { IconGradients, PlusIcon, TransferIcon } from "@/components/ui/icons";
import { useCreateTransfer, useDeleteTransfer, useTransfers } from "@/hooks/use-transfers";
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";
import { useWalletSearch } from "@/hooks/use-wallets";
import { useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";
import { formatWalletBalance } from "@/lib/wallet-format";
import { addCalendarDays, businessDateStartIso } from "@/lib/business-time";
import {
  CreateTransferInput,
  Transfer,
  TransferQuery,
  TransferSortField,
  TransferSortOrder,
} from "@/types/transfer";
import {
  CreateTransferConfirmationModal,
  DeleteTransferConfirmationModal,
} from "./components/TransferConfirmationModal";
import { TransferFormModal } from "./components/TransferFormModal";
import { TransferSkeleton } from "./components/TransferSkeleton";

const PAGE_SIZE = 10;

function startOfLocalDay(value: string): string {
  return businessDateStartIso(value);
}

function endOfLocalDay(value: string): string {
  return new Date(
    new Date(businessDateStartIso(addCalendarDays(value, 1))).getTime() - 1,
  ).toISOString();
}

const TransfersPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t, intlLocale, formatDate } = useI18n();

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [walletId, setWalletId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState("transferredAt:desc");
  const [page, setPage] = useState(1);
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreateConfirmationOpen, setIsCreateConfirmationOpen] = useState(false);
  const [draft, setDraft] = useState<CreateTransferInput | null>(null);
  const [selectedForDelete, setSelectedForDelete] = useState<Transfer | null>(null);

  const [sortBy, order] = sort.split(":") as [TransferSortField, TransferSortOrder];
  const query = useMemo<TransferQuery>(() => ({
    sortBy,
    order,
    page,
    limit: PAGE_SIZE,
    ...(deferredSearch ? { search: deferredSearch } : {}),
    ...(walletId ? { walletId } : {}),
    ...(dateFrom ? { dateFrom: startOfLocalDay(dateFrom) } : {}),
    ...(dateTo ? { dateTo: endOfLocalDay(dateTo) } : {}),
  }), [dateFrom, dateTo, deferredSearch, order, page, sortBy, walletId]);

  const transfersQuery = useTransfers(query);
  const walletsQuery = useWalletSearch({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
  }, true);
  const createTransferIdempotency = useIdempotencyKey();
  const createMutation = useCreateTransfer({ getIdempotencyKey: createTransferIdempotency.getKey });
  const deleteMutation = useDeleteTransfer();
  const wallets = useMemo(
    () => (walletsQuery.data?.data || []).filter((wallet) => !wallet.isArchived),
    [walletsQuery.data?.data],
  );

  useEffect(() => {
    setPage(1);
  }, [dateFrom, dateTo, deferredSearch, sort, walletId]);

  const totalItems = transfersQuery.data?.meta.total || 0;
  const totalPages = transfersQuery.data?.meta.totalPages || 0;

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const sortOptions = useMemo(() => [
    { value: "transferredAt:desc", label: t("transfer.sortOptions.dateDesc") },
    { value: "transferredAt:asc", label: t("transfer.sortOptions.dateAsc") },
    { value: "amount:desc", label: t("transfer.sortOptions.amountDesc") },
    { value: "amount:asc", label: t("transfer.sortOptions.amountAsc") },
    { value: "createdAt:desc", label: t("transfer.sortOptions.createdDesc") },
  ], [t]);
  const walletOptions = useMemo(() => [
    { value: "", label: t("transfer.allWallets") },
    ...wallets.map((wallet) => ({
      value: wallet.id,
      label: `${wallet.name} (${wallet.currency})`,
    })),
  ], [t, wallets]);

  const activeFiltersCount = Number(Boolean(walletId)) + Number(Boolean(dateFrom)) + Number(Boolean(dateTo));
  const hasFilters = Boolean(deferredSearch) || activeFiltersCount > 0;

  const resetFilters = () => {
    setSearch("");
    setWalletId("");
    setDateFrom("");
    setDateTo("");
    setSort("transferredAt:desc");
  };

  const openCreate = () => {
    createTransferIdempotency.resetKey();
    setDraft(null);
    setIsCreateOpen(true);
  };

  const reviewTransfer = (input: CreateTransferInput) => {
    setDraft(input);
    setIsCreateOpen(false);
    setIsCreateConfirmationOpen(true);
  };

  const returnToForm = () => {
    setIsCreateConfirmationOpen(false);
    setIsCreateOpen(true);
  };

  const confirmTransfer = () => {
    if (!draft) return;

    createMutation.mutate(draft, {
      onSuccess: () => {
        createTransferIdempotency.resetKey();
        openSnackbar({ type: "success", text: t("transfer.createSuccess") });
        setIsCreateConfirmationOpen(false);
        setDraft(null);
      },
      onError: (error) => {
        openSnackbar({
          type: "error",
          text: getErrorMessage(error, t("transfer.createFailed")),
        });
      },
    });
  };

  const confirmDelete = () => {
    if (!selectedForDelete) return;

    deleteMutation.mutate(selectedForDelete.id, {
      onSuccess: () => {
        openSnackbar({ type: "success", text: t("transfer.deleteSuccess") });
        setSelectedForDelete(null);
      },
      onError: (error) => {
        openSnackbar({
          type: "error",
          text: getErrorMessage(error, t("transfer.deleteFailed")),
        });
      },
    });
  };

  const createDisabled = walletsQuery.isLoading || walletsQuery.isError || wallets.length < 2;

  return (
    <Page className="page">
      <Header title={t("transfer.header")} showBackIcon onBackClick={() => navigate("/")} />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-4 pb-16">
        <Card className="overflow-hidden p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-clay bg-clay-warning/20 shadow-clay-pressed">
              <TransferIcon size={32} />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="clay-title-h2">{t("document.transfers")}</h1>
              <p className="clay-caption mt-0.5">
                {transfersQuery.isFetching ? t("transfer.syncing") : t("common.results", { count: totalItems })}
              </p>
            </div>
            <Button
              shape="pill"
              className="shrink-0 gap-1.5 px-4 text-sm"
              disabled={createDisabled}
              onClick={openCreate}
            >
              <PlusIcon size={18} /> {t("transfer.createShort")}
            </Button>
          </div>

          {!walletsQuery.isLoading && wallets.length < 2 && !walletsQuery.isError && (
            <button
              type="button"
              className="mt-3 w-full rounded-clay bg-clay-warning/15 p-3 text-left text-xs font-semibold text-clay-text transition-all duration-200 ease-in-out hover:bg-clay-warning/25"
              onClick={() => navigate("/wallets")}
            >
              {t("transfer.needTwoWalletsAction")}
            </button>
          )}
          {walletsQuery.isError && (
            <button
              type="button"
              className="mt-3 w-full rounded-clay bg-clay-expense/10 p-3 text-left text-xs font-semibold text-clay-expense transition-all duration-200 ease-in-out hover:bg-clay-expense/15"
              onClick={() => walletsQuery.refetch()}
            >
              {t("transfer.walletLoadFailed")} · {t("common.retry")}
            </button>
          )}
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-clay-text-muted">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
            </span>
            <Input
              aria-label={t("transfer.searchLabel")}
              placeholder={t("transfer.searchPlaceholder")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-11"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              className="flex items-center gap-1.5 text-xs font-bold text-clay-primary transition-all duration-200 ease-in-out hover:underline"
              onClick={() => setIsFilterExpanded((current) => !current)}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  className={`block transition-all duration-200 ease-in-out ${isFilterExpanded ? "rotate-180" : ""}`}
                >
                  <path
                    d="m4 6 4 4 4-4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              {t("transfer.filterTitle")} {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ""}
            </button>
            {hasFilters && (
              <button
                type="button"
                className="text-xs font-bold text-clay-expense transition-all duration-200 ease-in-out hover:underline"
                onClick={resetFilters}
              >
                {t("transfer.resetFilters")}
              </button>
            )}
          </div>

          {isFilterExpanded && (
            <div className="flex flex-col gap-3 border-t border-clay-highlight/20 pt-3">
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label={t("transfer.filterWallet")}
                  options={walletOptions}
                  value={walletId}
                  disabled={walletsQuery.isLoading || walletsQuery.isError}
                  onChange={(event) => setWalletId(event.target.value)}
                />
                <Select
                  label={t("transfer.sortBy")}
                  options={sortOptions}
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <LocalizedDateInput
                  label={t("transfer.dateFrom")}
                  type="date"
                  max={dateTo || undefined}
                  value={dateFrom}
                  onChange={(event) => setDateFrom(event.target.value)}
                />
                <LocalizedDateInput
                  label={t("transfer.dateTo")}
                  type="date"
                  min={dateFrom || undefined}
                  value={dateTo}
                  onChange={(event) => setDateTo(event.target.value)}
                />
              </div>
            </div>
          )}
        </Card>

        {transfersQuery.isLoading && (
          <div className="flex flex-col gap-3" aria-label={t("transfer.loading")}>
            {Array.from({ length: 4 }, (_, index) => <TransferSkeleton key={index} />)}
          </div>
        )}

        {transfersQuery.isError && (
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 text-xl font-bold text-clay-expense shadow-clay-pressed">!</div>
            <div>
              <h2 className="clay-title-h3">{t("transfer.loadFailed")}</h2>
              <p className="clay-caption mt-1">
                {getErrorMessage(transfersQuery.error, t("transfer.connectionFailed"))}
              </p>
            </div>
            <Button variant="secondary" className="text-sm" onClick={() => transfersQuery.refetch()}>
              {t("common.retry")}
            </Button>
          </Card>
        )}

        {!transfersQuery.isLoading && !transfersQuery.isError && (transfersQuery.data?.data.length || 0) === 0 && (
          <Card className="flex flex-col items-center gap-3 py-9 text-center">
            <div className="rounded-clay-lg bg-clay-info/15 p-4 shadow-clay-pressed">
              <TransferIcon size={42} />
            </div>
            <div>
              <h2 className="clay-title-h3">{t("transfer.empty")}</h2>
              <p className="clay-caption mt-1">
                {hasFilters ? t("transfer.emptyFilteredHint") : t("transfer.emptyHint")}
              </p>
            </div>
            {hasFilters ? (
              <Button variant="secondary" className="text-sm" onClick={resetFilters}>
                {t("transfer.clearFilters")}
              </Button>
            ) : (
              <Button className="text-sm" disabled={createDisabled} onClick={openCreate}>
                {t("transfer.create")}
              </Button>
            )}
          </Card>
        )}

        {!transfersQuery.isLoading && !transfersQuery.isError && (transfersQuery.data?.data?.length || 0) > 0 && (
          <div className="flex flex-col gap-3">
            {(transfersQuery.data?.data || []).map((transfer) => (
              <Card key={transfer.id} className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex shrink-0 items-center">
                    <WalletArtwork icon={transfer.sourceWallet.icon} color={transfer.sourceWallet.color} size="sm" />
                    <span className="-mx-1 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-clay-warning text-xs font-bold text-clay-text shadow-clay-raised">→</span>
                    <WalletArtwork icon={transfer.destinationWallet.icon} color={transfer.destinationWallet.color} size="sm" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-clay-text">
                          {transfer.sourceWallet.name} → {transfer.destinationWallet.name}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-clay-text-muted">
                          {formatDate(transfer.transferredAt, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <p className="shrink-0 font-baloo text-base font-bold text-clay-primary tabular-nums">
                        {formatWalletBalance(transfer.amount, transfer.sourceWallet.currency, intlLocale)}
                      </p>
                    </div>

                    <div className="mt-2 flex items-end justify-between gap-2 border-t border-clay-highlight/20 pt-2">
                      <p className="min-w-0 flex-1 break-words text-xs font-semibold text-clay-text-muted">
                        {transfer.note || t("transfer.noNote")}
                      </p>
                      <button
                        type="button"
                        aria-label={t("transfer.deleteAria", {
                          source: transfer.sourceWallet.name,
                          destination: transfer.destinationWallet.name,
                        })}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-clay-expense/10 text-clay-expense shadow-clay-pressed transition-all duration-200 ease-in-out hover:bg-clay-expense/20 active:translate-y-[1px]"
                        onClick={() => setSelectedForDelete(transfer)}
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 10v6m4-6v6" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {!transfersQuery.isLoading && !transfersQuery.isError && totalPages > 1 && (
          <nav className="flex items-center justify-between gap-3" aria-label={t("transfer.paginationLabel")}>
            <Button
              variant="secondary"
              className="px-4 text-sm"
              disabled={page <= 1 || transfersQuery.isFetching}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              {t("common.previous")}
            </Button>
            <span className="clay-caption font-bold">
              {t("common.pageOf", { page, total: totalPages })}
            </span>
            <Button
              variant="secondary"
              className="px-4 text-sm"
              disabled={page >= totalPages || transfersQuery.isFetching}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              {t("common.next")}
            </Button>
          </nav>
        )}
      </main>

      <TransferFormModal
        isOpen={isCreateOpen}
        draft={draft}
        onClose={() => {
          setIsCreateOpen(false);
          setDraft(null);
        }}
        onSubmit={reviewTransfer}
      />
      <CreateTransferConfirmationModal
        isOpen={isCreateConfirmationOpen}
        draft={draft}
        wallets={wallets}
        isSubmitting={createMutation.isPending}
        onBack={returnToForm}
        onConfirm={confirmTransfer}
      />
      <DeleteTransferConfirmationModal
        isOpen={Boolean(selectedForDelete)}
        transfer={selectedForDelete}
        isSubmitting={deleteMutation.isPending}
        onClose={() => setSelectedForDelete(null)}
        onConfirm={confirmDelete}
      />
    </Page>
  );
};

export default TransfersPage;
