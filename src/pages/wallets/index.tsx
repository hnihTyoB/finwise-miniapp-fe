import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Header, Page, useLocation, useNavigate, useSnackbar } from "zmp-ui";
import { WalletCard } from "@/components/shared/WalletCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { IconGradients, PlusIcon, WalletIcon } from "@/components/ui/icons";
import { useCreateWallet, useSetDefaultWallet, useWalletSearch, useWallets } from "@/hooks/use-wallets";
import { getErrorMessage } from "@/lib/error-message";
import { isFromReports } from "@/lib/navigation-state";
import { formatWalletBalance, groupBalancesByCurrency } from "@/lib/wallet-format";
import { SortOrder, WalletInput, WalletQuery, WalletSortField } from "@/types/wallet";
import { WalletFormModal } from "./components/WalletFormModal";
import { WalletSkeleton } from "./components/WalletSkeleton";
import { useI18n } from "@/i18n";
import { JoinWalletModal } from "@/components/shared-wallets/JoinWalletModal";
import { InviteMemberModal } from "@/components/shared-wallets/InviteMemberModal";
import { UsersIcon } from "@/components/ui/icons";
import { analytics } from "@/lib/analytics";

const PAGE_SIZE = 6;

const WalletsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const { intlLocale, t } = useI18n();

  // Liquid Wallets State
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim().toLocaleLowerCase(intlLocale));
  const [includeArchived, setIncludeArchived] = useState(false);
  const [spendingScope, setSpendingScope] = useState<"ALL" | "PERSONAL" | "SHARED">("ALL");
  const [sort, setSort] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [sharingWallet, setSharingWallet] = useState<{ id: string; name: string } | null>(null);

  const sortOptions = useMemo(() => [
    { value: "createdAt:desc", label: t("wallet.sort.createdDesc") },
    { value: "updatedAt:desc", label: t("wallet.sort.updatedDesc") },
    { value: "name:asc", label: t("wallet.sort.nameAsc") },
    { value: "name:desc", label: t("wallet.sort.nameDesc") },
    { value: "balance:desc", label: t("wallet.sort.balanceDesc") },
    { value: "balance:asc", label: t("wallet.sort.balanceAsc") },
  ], [t]);

  const [sortBy, order] = sort.split(":") as [WalletSortField, SortOrder];
  const query = useMemo<WalletQuery>(() => ({
    includeArchived,
    type: "STANDARD",
    spendingScope: spendingScope === "ALL" ? undefined : spendingScope,
    sortBy,
    order,
    page,
    limit: PAGE_SIZE,
  }), [includeArchived, order, page, sortBy, spendingScope]);

  const summaryQuery = useMemo<WalletQuery>(() => ({
    includeArchived: false,
    type: "STANDARD",
    sortBy: "createdAt",
    order: "desc",
    page: 1,
    limit: 100,
  }), []);

  const paginatedWalletsQuery = useWallets(query);
  const searchedWalletsQuery = useWalletSearch(
    { includeArchived, sortBy, order, type: "STANDARD" },
    Boolean(deferredSearch),
  );
  const walletsQuery = deferredSearch ? searchedWalletsQuery : paginatedWalletsQuery;
  const summary = useWallets(summaryQuery);
  const createMutation = useCreateWallet();
  const setDefaultMutation = useSetDefaultWallet();

  useEffect(() => {
    setPage(1);
  }, [deferredSearch, includeArchived, sort, spendingScope]);

  const filteredWallets = useMemo(() => {
    const wallets = walletsQuery.data?.data || [];
    if (!deferredSearch) {
      return wallets;
    }

    return wallets.filter((wallet) => [wallet.name, wallet.description || "", wallet.currency]
      .some((value) => value.toLocaleLowerCase(intlLocale).includes(deferredSearch)));
  }, [deferredSearch, intlLocale, walletsQuery.data?.data]);

  const visibleWallets = deferredSearch
    ? filteredWallets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : filteredWallets;
  const totalItems = deferredSearch ? filteredWallets.length : (walletsQuery.data?.meta?.total ?? (walletsQuery.data?.data?.length || 0));
  const totalPages = deferredSearch
    ? Math.ceil(filteredWallets.length / PAGE_SIZE)
    : (walletsQuery.data?.meta?.totalPages ?? (totalItems > 0 ? 1 : 0));
  const balances = groupBalancesByCurrency(summary.data?.data || []);
  const activeWalletCount = summary.data?.meta?.total ?? (summary.data?.data?.length || 0);

  useEffect(() => {
    if (totalPages > 0 && page > totalPages) {
      setPage(totalPages);
    } else if (!walletsQuery.isFetching && walletsQuery.data && totalPages === 0 && page > 1) {
      setPage(1);
    }
  }, [page, totalPages, walletsQuery.data, walletsQuery.isFetching]);

  const handleCreate = (input: WalletInput) => {
    createMutation.mutate(input, {
      onSuccess: () => {
        analytics.track("wallet_created", {
          currency: input.currency,
          type: input.type,
        });
        setIsCreateOpen(false);
        openSnackbar({ type: "success", text: t("wallet.createSuccess") });
      },
      onError: (error) => {
        openSnackbar({ type: "error", text: getErrorMessage(error, t("wallet.createFailed")) });
      },
    });
  };

  const handleSetDefault = (id: string) => {
    setDefaultMutation.mutate(id, {
      onSuccess: () => openSnackbar({ type: "success", text: t("wallet.defaultUpdated") }),
      onError: (error) => openSnackbar({ type: "error", text: getErrorMessage(error, t("wallet.defaultFailed")) }),
    });
  };

  return (
    <Page className="page">
      <Header
        title={t("wallet.header")}
        showBackIcon
        onBackClick={() => isFromReports(location.state) ? navigate(-1) : navigate("/")}
      />
      <IconGradients />

      <main className="mx-auto mt-3 flex w-full max-w-lg flex-col gap-4 pb-12">
        {/* Executive Summary Card */}
        <Card className="relative overflow-hidden !bg-clay-primary-dark p-5 !text-clay-on-primary">
          <div className="absolute -right-6 -top-7 h-28 w-28 rounded-full bg-clay-on-primary/10" />
          <div className="absolute -bottom-9 right-16 h-24 w-24 rounded-full bg-clay-primary-dark/25" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="font-nunito text-sm font-bold text-clay-on-primary">{t("wallet.summary")}</p>
              {summary.isLoading ? (
                <div className="mt-3 h-8 w-40 animate-pulse rounded-full bg-clay-on-primary/20" />
              ) : balances.length > 0 ? (
                <div className="mt-2 flex flex-col gap-1">
                  {balances.map((item) => (
                    <p key={item.currency} className="font-baloo text-2xl font-bold text-clay-on-primary">
                      {formatWalletBalance(item.balance, item.currency, intlLocale)}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="mt-2 font-baloo text-2xl font-bold text-clay-on-primary">{t("wallet.noBalance")}</p>
              )}
              <p className="mt-2 font-nunito text-xs font-semibold text-clay-on-primary">{t("wallet.activeCount", { count: activeWalletCount })}</p>
            </div>
            <div className="rounded-clay bg-clay-on-primary/20 p-3 shadow-clay-pressed"><WalletIcon size={30} /></div>
          </div>
        </Card>

        {/* Action Header */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="clay-title-h2">{t("wallet.list")}</h1>
            <p className="clay-caption">{walletsQuery.isFetching ? t("wallet.syncing") : t("common.results", { count: totalItems })}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              shape="pill"
              className="gap-1.5 px-3.5 py-2 text-sm"
              onClick={() => {
                setJoinCode("");
                setIsJoinOpen(true);
              }}
            >
              <UsersIcon size={16} /> {t("sharedWallet.joinModal.button")}
            </Button>
            <Button shape="pill" className="gap-2 px-4 py-2 text-sm" onClick={() => setIsCreateOpen(true)}>
              <PlusIcon size={18} /> {t("wallet.create")}
            </Button>
          </div>
        </div>

        {/* Scope Tabs */}
        <div className="grid grid-cols-3 gap-2 p-1.5 rounded-clay bg-clay-surface border border-clay-border/80 shadow-clay-pressed">
          {(
            [
              { key: "ALL", label: t("sharedWallet.scope.all") },
              { key: "PERSONAL", label: t("sharedWallet.scope.personal") },
              { key: "SHARED", label: t("sharedWallet.scope.shared") },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSpendingScope(tab.key)}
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

        {/* Search & Sort Filters */}
        <Card className="flex flex-col gap-3 p-4">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-clay-text-muted">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
            </span>
            <Input
              aria-label={t("wallet.searchLabel")}
              placeholder={t("wallet.searchPlaceholder")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-11"
            />
          </div>
          <div className="grid grid-cols-[1fr_auto] items-end gap-3">
            <Select aria-label={t("wallet.sortLabel")} options={sortOptions} value={sort} onChange={(event) => setSort(event.target.value)} />
            <label className="flex h-[50px] cursor-pointer items-center gap-2 rounded-clay-sm bg-clay-bg px-3 shadow-clay-pressed transition-all duration-200 ease-in-out">
              <input type="checkbox" checked={includeArchived} onChange={(event) => setIncludeArchived(event.target.checked)} className="h-4 w-4 accent-clay-primary" />
              <span className="whitespace-nowrap font-nunito text-xs font-bold text-clay-text">{t("wallet.includeArchived")}</span>
            </label>
          </div>
        </Card>

        {/* Loading State */}
        {walletsQuery.isLoading && (
          <div className="flex flex-col gap-4" aria-label={t("wallet.loadingList")}>
            {Array.from({ length: 3 }, (_, index) => <WalletSkeleton key={index} />)}
          </div>
        )}

        {/* Error State */}
        {walletsQuery.isError && (
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 text-clay-expense shadow-clay-pressed">!</div>
            <div>
              <h2 className="clay-title-h3">{t("wallet.loadFailed")}</h2>
              <p className="clay-caption mt-1">{getErrorMessage(walletsQuery.error, t("wallet.connectionFailed"))}</p>
            </div>
            <Button variant="secondary" className="text-sm" onClick={() => walletsQuery.refetch()}>{t("common.retry")}</Button>
          </Card>
        )}

        {/* Empty State */}
        {!walletsQuery.isLoading && !walletsQuery.isError && visibleWallets.length === 0 && (
          <Card className="flex flex-col items-center gap-3 py-9 text-center">
            <div className="rounded-clay-lg bg-clay-info/15 p-4 shadow-clay-pressed"><WalletIcon size={42} /></div>
            <div>
              <h2 className="clay-title-h3">{deferredSearch ? t("wallet.notFound") : includeArchived ? t("wallet.empty") : t("wallet.first")}</h2>
              <p className="clay-caption mt-1 max-w-xs">{deferredSearch ? t("wallet.searchHint") : t("wallet.emptyHint")}</p>
            </div>
            {!deferredSearch && <Button className="gap-2 text-sm" onClick={() => setIsCreateOpen(true)}><PlusIcon size={18} /> {t("wallet.createNew")}</Button>}
          </Card>
        )}

        {/* Wallets List */}
        {!walletsQuery.isLoading && !walletsQuery.isError && visibleWallets.length > 0 && (
          <div className={`flex flex-col gap-4 transition-opacity duration-200 ease-in-out ${walletsQuery.isFetching ? "opacity-65" : "opacity-100"}`}>
            {visibleWallets.map((wallet) => (
              <WalletCard
                key={wallet.id}
                wallet={wallet}
                onClick={() => navigate(`/wallets/${wallet.id}`)}
                onSetDefault={() => handleSetDefault(wallet.id)}
                isSettingDefault={setDefaultMutation.isPending && setDefaultMutation.variables === wallet.id}
                onShare={(w) => setSharingWallet({ id: w.id, name: w.name })}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav className="flex items-center justify-between gap-3" aria-label={t("wallet.paginationLabel")}>
            <Button variant="secondary" className="px-4 text-sm" disabled={page <= 1 || walletsQuery.isFetching} onClick={() => setPage((current) => current - 1)}>{t("common.previous")}</Button>
            <span className="rounded-full bg-clay-surface px-4 py-2 font-nunito text-sm font-bold text-clay-text shadow-clay-pressed">{t("common.pageOf", { page, total: totalPages })}</span>
            <Button variant="secondary" className="px-4 text-sm" disabled={page >= totalPages || walletsQuery.isFetching} onClick={() => setPage((current) => current + 1)}>{t("common.next")}</Button>
          </nav>
        )}
      </main>

      {/* Modal tạo / sửa ví thường */}
      <WalletFormModal
        isOpen={isCreateOpen}
        isSubmitting={createMutation.isPending}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />

      {/* Modal mời thành viên & tạo QR */}
      {sharingWallet && (
        <InviteMemberModal
          isOpen={Boolean(sharingWallet)}
          onClose={() => setSharingWallet(null)}
          walletId={sharingWallet.id}
          walletName={sharingWallet.name}
        />
      )}

      {/* Modal tham gia ví dùng chung */}
      <JoinWalletModal
        isOpen={isJoinOpen}
        initialCode={joinCode}
        onClose={() => {
          setIsJoinOpen(false);
          setJoinCode("");
        }}
        onSuccess={(id) => navigate(`/wallets/${id}`)}
      />
    </Page>
  );
};

export default WalletsPage;
