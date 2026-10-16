import React from "react";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SharedWalletBadge } from "./SharedWalletBadge";
import { useSharedWalletAnalytics } from "@/hooks/use-shared-wallets";
import { useI18n } from "@/i18n";

interface SharedWalletAnalyticsCardProps {
  walletId: string;
  currency: string;
}

export const SharedWalletAnalyticsCard: React.FC<SharedWalletAnalyticsCardProps> = ({
  walletId,
  currency,
}) => {
  const { t } = useI18n();
  const { data: analyticsRes, isLoading } = useSharedWalletAnalytics(walletId);

  if (isLoading) {
    return (
      <div className="h-64 rounded-clay bg-clay-bg/60 border border-clay-border animate-pulse" />
    );
  }

  const analytics = analyticsRes?.data;
  if (!analytics) return null;

  const totalExpenseNum = Number(analytics.totalSpent || analytics.totalExpense || 0);
  const totalIncomeNum = Number(analytics.totalIncome || 0);

  return (
    <div className="flex flex-col gap-4">
      {/* Top Overview Cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="flex flex-col gap-1 !p-3.5 bg-clay-expense/5 border border-clay-expense/20">
          <span className="text-xs text-clay-text-muted font-bold">
            {t("sharedWallet.analytics.totalSpent")}
          </span>
          <span className="font-baloo text-lg font-bold text-clay-expense">
            {totalExpenseNum.toLocaleString("vi-VN")} {currency}
          </span>
        </Card>

        <Card className="flex flex-col gap-1 !p-3.5 bg-clay-income/5 border border-clay-income/20">
          <span className="text-xs text-clay-text-muted font-bold">
            {t("sharedWallet.analytics.totalInjected")}
          </span>
          <span className="font-baloo text-lg font-bold text-clay-income">
            {totalIncomeNum.toLocaleString("vi-VN")} {currency}
          </span>
        </Card>
      </div>

      {/* Member Spending Breakdown */}
      <Card className="flex flex-col gap-3.5 !p-4 border border-clay-border/80 shadow-clay-raised">
        <div className="flex items-center justify-between">
          <h4 className="font-baloo text-base font-bold text-clay-text">
            {t("sharedWallet.analytics.breakdownTitle")}
          </h4>
          <span className="text-xs text-clay-text-muted">
            {t("sharedWallet.analytics.memberCount", { count: analytics.memberBreakdown?.length || 0 })}
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {analytics.memberBreakdown?.map((member) => {
            const spentNum = Number(member.spentAmount || member.totalSpent || 0);
            const percent = Number(member.spendingPercentage || member.percentage || 0);

            return (
              <div key={member.userId} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Avatar
                      src={member.avatarUrl || undefined}
                      alt={member.fullName || "Member"}
                      size="sm"
                      className="!w-6 !h-6"
                    />
                    <span className="font-bold text-clay-text">
                      {member.nickname || member.fullName || t("sharedWallet.analytics.defaultMemberName")}
                    </span>
                    <SharedWalletBadge role={member.role} showIcon={false} className="!text-[10px] !py-0 !px-1.5" />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-bold text-clay-text">
                      {spentNum.toLocaleString("vi-VN")} {currency}
                    </span>
                    <span className="text-clay-text-muted font-semibold w-10 text-right">
                      {percent.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <ProgressBar
                  value={percent}
                  type={percent > 50 ? "expense" : percent > 25 ? "warning" : "primary"}
                />
              </div>
            );
          })}
        </div>
      </Card>

      {/* Settlement Summary (Đối soát đóng góp & chi tiêu) */}
      {analytics.settlementSummary && analytics.settlementSummary.length > 0 && (
        <Card className="flex flex-col gap-3 !p-4 border border-clay-border/80 shadow-clay-raised">
          <h4 className="font-baloo text-base font-bold text-clay-text">
            {t("sharedWallet.analytics.settlementTitle")}
          </h4>
          <p className="text-xs text-clay-text-muted">
            {t("sharedWallet.analytics.settlementSubtitle")}
          </p>

          <div className="flex flex-col divide-y divide-clay-border/40">
            {analytics.settlementSummary.map((item) => {
              const netNum = Number(item.netBalance || 0);
              const isPositive = netNum >= 0;

              return (
                <div
                  key={item.userId}
                  className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-xs"
                >
                  <span className="font-bold text-clay-text">
                    {item.fullName || t("sharedWallet.analytics.defaultMemberName")}
                  </span>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[10px] text-clay-text-muted block">
                        {t("sharedWallet.analytics.injectedVsSpent")}
                      </span>
                      <span className="text-clay-text-muted">
                        {Number(item.totalInjected).toLocaleString("vi-VN")} / {Number(item.totalSpent).toLocaleString("vi-VN")}
                      </span>
                    </div>
                    <div className="text-right min-w-[70px]">
                      <span className="text-[10px] text-clay-text-muted block">
                        {t("sharedWallet.analytics.netDifference")}
                      </span>
                      <span className={`font-bold ${isPositive ? "text-clay-income" : "text-clay-expense"}`}>
                        {isPositive ? "+" : ""}{netNum.toLocaleString("vi-VN")}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};
