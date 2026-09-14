import React from "react";
import { Card } from "@/components/ui/Card";
import { ChevronRightIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { TransactionType } from "@/types/category";
import { FinancialMetric, ReportWallet } from "@/types/report";

interface OverviewMetricsProps {
  metric: FinancialMetric;
  wallets: ReportWallet[];
  onOpenBalance?: () => void;
  onOpenTransactions?: (type?: TransactionType) => void;
  onOpenWallet?: (id: string) => void;
}

const safeNumber = (value: string | null | undefined): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const OverviewMetrics: React.FC<OverviewMetricsProps> = ({
  metric,
  wallets,
  onOpenBalance,
  onOpenTransactions,
  onOpenWallet,
}) => {
  const { t, formatCurrency } = useI18n();
  const money = (value: string) => formatCurrency(safeNumber(value), metric.currency);
  const metricCards = [
    { key: "balance", label: t("report.metrics.balance"), value: money(metric.currentBalance), tone: "bg-clay-info/15 text-clay-info", symbol: "=", onOpen: onOpenBalance },
    { key: "income", label: t("report.metrics.income"), value: money(metric.income), tone: "bg-clay-income/15 text-clay-income", symbol: "↑", onOpen: onOpenTransactions ? () => onOpenTransactions("INCOME") : undefined },
    { key: "expense", label: t("report.metrics.expense"), value: money(metric.expense), tone: "bg-clay-expense/15 text-clay-expense", symbol: "↓", onOpen: onOpenTransactions ? () => onOpenTransactions("EXPENSE") : undefined },
    { key: "saving", label: t("report.metrics.saving"), value: money(metric.netCashFlow), tone: safeNumber(metric.netCashFlow) >= 0 ? "bg-clay-primary/15 text-clay-primary" : "bg-clay-expense/15 text-clay-expense", symbol: "◆", onOpen: onOpenTransactions ? () => onOpenTransactions() : undefined },
  ];

  return (
    <section aria-labelledby="report-overview-heading" className="flex flex-col gap-3">
      <div className="px-1">
        <h2 id="report-overview-heading" className="clay-title-h2">{t("report.overview.title")}</h2>
        <p className="clay-caption">{t("report.overview.subtitle", { currency: metric.currency })}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metricCards.map((item) => (
          <Card
            key={item.key}
            hoverable={Boolean(item.onOpen)}
            className="min-w-0 p-4 focus:outline-none focus:ring-2 focus:ring-clay-primary/30"
            role={item.onOpen ? "button" : undefined}
            tabIndex={item.onOpen ? 0 : undefined}
            aria-label={item.onOpen ? `${item.label}: ${item.value}. ${t("common.viewDetails")}` : undefined}
            onClick={item.onOpen}
            onKeyDown={item.onOpen ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                item.onOpen?.();
              }
            } : undefined}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className={`flex h-9 w-9 items-center justify-center rounded-clay-sm font-baloo text-lg font-bold shadow-clay-pressed ${item.tone}`} aria-hidden="true">
                {item.symbol}
              </div>
              {item.onOpen && <ChevronRightIcon size={16} aria-hidden="true" />}
            </div>
            <p className="font-nunito text-xs font-bold text-clay-text-muted">{item.label}</p>
            <p className="mt-1 break-words font-baloo text-lg font-bold leading-tight text-clay-text">{item.value}</p>
          </Card>
        ))}
      </div>

      {wallets.length > 1 && (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="clay-title-h3">{t("report.wallets.title")}</h3>
              <p className="clay-caption">{t("report.wallets.subtitle", { currency: metric.currency })}</p>
            </div>
            <span className="rounded-full bg-clay-info/15 px-3 py-1 font-nunito text-xs font-bold text-clay-info">{wallets.length}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {wallets.map((wallet) => (
              <button
                key={wallet.id}
                type="button"
                disabled={!onOpenWallet}
                onClick={() => onOpenWallet?.(wallet.id)}
                aria-label={onOpenWallet ? `${wallet.name}: ${money(wallet.balance)}. ${t("common.viewDetails")}` : undefined}
                className="flex items-center justify-between gap-3 rounded-clay-sm bg-clay-bg p-3 text-left shadow-clay-pressed transition-all duration-200 ease-in-out enabled:hover:-translate-y-0.5 enabled:hover:shadow-clay-raised enabled:focus:outline-none enabled:focus:ring-2 enabled:focus:ring-clay-primary/30 disabled:cursor-default"
              >
                <div className="min-w-0">
                  <p className="truncate font-nunito text-sm font-bold text-clay-text">{wallet.name}</p>
                  <p className="clay-caption">{wallet.isDefault ? t("report.wallets.default") : wallet.currency}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <p className="font-baloo text-sm font-bold text-clay-text">{money(wallet.balance)}</p>
                  {onOpenWallet && <ChevronRightIcon size={15} aria-hidden="true" />}
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}
    </section>
  );
};
