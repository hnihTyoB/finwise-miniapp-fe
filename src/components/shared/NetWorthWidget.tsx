import React, { useMemo } from "react";
import { useNavigate } from "zmp-ui";
import { useDebts } from "@/hooks/use-debts";
import { useWallets } from "@/hooks/use-wallets";
import { useI18n } from "@/i18n";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon, ScaleIcon } from "@/components/ui/icons";

export interface NetWorthWidgetProps {
  clickable?: boolean;
}

export const NetWorthWidget: React.FC<NetWorthWidgetProps> = ({ clickable = true }) => {
  const navigate = useNavigate();
  const { t, formatCurrency } = useI18n();

  // 1. Fetch Wallets balance (separating Liquid from Term Deposits)
  const walletsQuery = useWallets({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });

  const { liquidWalletsTotal, savingsTotal } = useMemo(() => {
    const wallets = walletsQuery.data?.data || [];
    let liquid = 0;
    let savings = 0;
    for (const w of wallets) {
      if (w.isArchived) continue;
      const bal = Number(w.balance || 0);
      if (w.type === "SAVINGS_ACCOUNT") {
        savings += bal;
      } else {
        liquid += bal;
      }
    }
    return { liquidWalletsTotal: liquid, savingsTotal: savings };
  }, [walletsQuery.data?.data]);

  // 2. Fetch Debts Summary (Lending & Borrowing)
  const debtsQuery = useDebts({ page: 1, limit: 1 });
  const summary = debtsQuery.data?.summary || { totalBorrowing: 0, totalLending: 0 };
  const totalLending = summary.totalLending || 0;
  const totalBorrowing = summary.totalBorrowing || 0;

  // Net Worth = Liquid Wallets + Savings Deposits + Lending - Borrowing
  const netWorth = liquidWalletsTotal + savingsTotal + totalLending - totalBorrowing;

  const isLoading = walletsQuery.isLoading || debtsQuery.isLoading;

  if (isLoading) {
    return (
      <div className="w-full rounded-clay-lg bg-clay-surface p-4 sm:p-5 shadow-clay-raised border border-clay-highlight/40 animate-pulse flex flex-col gap-3">
        <div className="flex items-center justify-between pb-2 border-b border-clay-text-muted/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-clay-primary/15" />
            <div className="h-4 w-24 rounded-full bg-clay-primary/20" />
          </div>
          <div className="h-4 w-12 rounded-full bg-clay-primary/15" />
        </div>
        <div className="py-2 space-y-2">
          <div className="h-8 w-44 rounded-full bg-clay-primary/25" />
          <div className="h-3 w-3/4 rounded-full bg-clay-primary/10" />
        </div>
        <div className="grid grid-cols-4 gap-2 pt-1">
          <div className="h-14 rounded-clay-sm bg-clay-bg/80" />
          <div className="h-14 rounded-clay-sm bg-teal-500/10" />
          <div className="h-14 rounded-clay-sm bg-clay-income/10" />
          <div className="h-14 rounded-clay-sm bg-clay-expense/10" />
        </div>
      </div>
    );
  }

  const isPositive = netWorth >= 0;

  return (
    <Card
      hoverable={clickable}
      onClick={clickable ? () => navigate("/debts") : undefined}
      className="group relative overflow-hidden p-4 sm:p-5 flex flex-col gap-3"
    >
      {/* Decorative clay ambient circles */}
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-clay-primary/10 pointer-events-none" />

      {/* Header */}
      <div className="relative flex items-center justify-between pb-2 border-b border-clay-text-muted/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-clay-primary/15 text-clay-primary flex items-center justify-center shadow-clay-pressed">
            <ScaleIcon size={18} />
          </div>
          <div>
            <span className="font-baloo font-bold text-xs uppercase tracking-wider text-clay-text-muted">
              {t("debts.netWorthTitle")}
            </span>
          </div>
        </div>

        {clickable && (
          <div className="flex items-center text-xs text-clay-primary font-semibold transition-transform duration-200 group-hover:translate-x-0.5">
            <span>{t("common.detail")}</span>
            <ChevronRightIcon size={16} />
          </div>
        )}
      </div>

      {/* Main Net Worth Amount */}
      <div className="relative py-1">
        <div
          className={`font-baloo font-extrabold text-2xl sm:text-3xl tracking-tight ${
            isPositive ? "text-clay-primary" : "text-clay-expense"
          }`}
        >
          {formatCurrency(netWorth, "VND")}
        </div>
        <p className="text-[11px] font-nunito text-clay-text-muted mt-0.5">
          {t("debts.netWorthDesc")}
        </p>
      </div>

      {/* 4 Component Breakdown Cards */}
      <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        {/* Liquid Wallets */}
        <div className="rounded-clay-sm bg-clay-bg/85 p-2.5 border border-clay-highlight/40 flex flex-col justify-between">
          <span className="text-[10px] text-clay-text-muted font-bold truncate">
            {t("debts.liquidWallets")}
          </span>
          <span className="font-nunito font-extrabold text-[12px] sm:text-xs text-clay-text mt-1 truncate">
            {formatCurrency(liquidWalletsTotal, "VND")}
          </span>
        </div>

        {/* Term Deposits */}
        <div className="rounded-clay-sm bg-teal-500/10 p-2.5 border border-teal-500/25 flex flex-col justify-between">
          <span className="text-[10px] text-teal-700 font-bold truncate">
            {t("debts.savingsDeposits")}
          </span>
          <span className="font-nunito font-extrabold text-[12px] sm:text-xs text-teal-700 mt-1 truncate">
            {formatCurrency(savingsTotal, "VND")}
          </span>
        </div>

        {/* Lending */}
        <div className="rounded-clay-sm bg-clay-income/10 p-2.5 border border-clay-income/25 flex flex-col justify-between">
          <span className="text-[10px] text-clay-income font-bold truncate">
            + {t("debts.tabs.receivable")}
          </span>
          <span className="font-nunito font-extrabold text-[12px] sm:text-xs text-clay-income mt-1 truncate">
            {formatCurrency(totalLending, "VND")}
          </span>
        </div>

        {/* Borrowing */}
        <div className="rounded-clay-sm bg-clay-expense/10 p-2.5 border border-clay-expense/25 flex flex-col justify-between">
          <span className="text-[10px] text-clay-expense font-bold truncate">
            - {t("debts.tabs.payable")}
          </span>
          <span className="font-nunito font-extrabold text-[12px] sm:text-xs text-clay-expense mt-1 truncate">
            {formatCurrency(totalBorrowing, "VND")}
          </span>
        </div>
      </div>
    </Card>
  );
};
