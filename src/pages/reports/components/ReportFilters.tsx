import React from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { useI18n } from "@/i18n";
import { ReportPeriodPreset } from "@/types/report";
import { Wallet } from "@/types/wallet";

interface ReportFiltersProps {
  period: ReportPeriodPreset;
  dateFrom: string;
  dateTo: string;
  walletId: string;
  currency: string;
  wallets: Wallet[];
  isLoadingWallets: boolean;
  dateError?: string;
  onPeriodChange: (period: ReportPeriodPreset) => void;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onWalletChange: (value: string) => void;
  onCurrencyChange: (value: string) => void;
  onReset: () => void;
}

export const ReportFilters: React.FC<ReportFiltersProps> = ({
  period,
  dateFrom,
  dateTo,
  walletId,
  currency,
  wallets,
  isLoadingWallets,
  dateError,
  onPeriodChange,
  onDateFromChange,
  onDateToChange,
  onWalletChange,
  onCurrencyChange,
  onReset,
}) => {
  const { t } = useI18n();
  const currencies = Array.from(new Set(wallets.map((wallet) => wallet.currency))).sort();

  return (
    <Card className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <div>
          <h2 className="clay-title-h3">{t("report.filters.title")}</h2>
          <p className="clay-caption">{t("report.filters.hint")}</p>
        </div>
        {(period !== "MONTH" || walletId || currency) && (
          <Button variant="ghost" className="shrink-0 px-3 text-sm" onClick={onReset}>
            {t("report.filters.reset")}
          </Button>
        )}
      </div>

      <Tabs
        activeTab={period}
        onChange={(key) => onPeriodChange(key as ReportPeriodPreset)}
        tabs={(["DAY", "WEEK", "MONTH", "YEAR", "CUSTOM"] as const).map((key) => ({
          key,
          label: t(`report.period.${key.toLowerCase()}`),
        }))}
      />

      {period === "CUSTOM" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <LocalizedDateInput
            type="date"
            label={t("report.filters.dateFrom")}
            value={dateFrom}
            max={dateTo || undefined}
            error={dateError}
            onChange={(event) => onDateFromChange(event.target.value)}
          />
          <LocalizedDateInput
            type="date"
            label={t("report.filters.dateTo")}
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(event) => onDateToChange(event.target.value)}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Select
          label={t("report.filters.wallet")}
          value={walletId}
          disabled={isLoadingWallets}
          onChange={(event) => onWalletChange(event.target.value)}
          options={[
            { value: "", label: t("report.filters.allWallets") },
            ...wallets.map((wallet) => ({ value: wallet.id, label: `${wallet.name} · ${wallet.currency}` })),
          ]}
        />
        <Select
          label={t("report.filters.currency")}
          value={currency}
          disabled={Boolean(walletId) || isLoadingWallets}
          onChange={(event) => onCurrencyChange(event.target.value)}
          options={[
            { value: "", label: t("report.filters.allCurrencies") },
            ...currencies.map((code) => ({ value: code, label: code })),
          ]}
        />
      </div>
    </Card>
  );
};
