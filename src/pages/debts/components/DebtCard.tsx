import React from "react";
import { useNavigate } from "zmp-ui";
import { DebtContract, DebtStatus } from "@/types/debt";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ChevronRightIcon, DebtIcon, HandshakeIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";

export interface DebtCardProps {
  debt: DebtContract;
}

export const DebtCard: React.FC<DebtCardProps> = ({ debt }) => {
  const navigate = useNavigate();
  const { t, formatCurrency, formatDate } = useI18n();

  const isPayable = debt.type === "DEBT_PAYABLE";
  const remaining = Number(debt.remainingPrincipal || 0);
  const principal = Number(debt.principal || 0);

  // Status mapping to Design System badge types
  const statusBadgeType: Record<DebtStatus, BadgeType> = {
    DRAFT: "info",
    ACTIVE: "primary",
    OVERDUE: "warning",
    COMPLETED: "income",
    DEFAULTED: "expense",
    CANCELLED: "expense",
    SETTLED_EARLY: "income",
  };

  const statusKeyMap: Record<DebtStatus, string> = {
    DRAFT: "draft",
    ACTIVE: "active",
    OVERDUE: "overdue",
    COMPLETED: "completed",
    DEFAULTED: "defaulted",
    CANCELLED: "cancelled",
    SETTLED_EARLY: "settledEarly",
  };

  const statusLabel = t(`debts.status.${statusKeyMap[debt.status] || "active"}`);

  // Method label
  const methodLabel =
    debt.method === "REDUCING_BALANCE"
      ? t("debts.methods.reducingBalance")
      : debt.method === "FIXED_ANNUITY"
      ? t("debts.methods.fixedAnnuity")
      : t("debts.methods.interestOnly");

  // Progress
  const progressPercent =
    debt.metrics?.progressPercent ??
    (principal > 0
      ? Math.max(0, Math.min(100, Math.round(((principal - remaining) / principal) * 100)))
      : 0);

  return (
    <Card
      hoverable
      onClick={() => navigate(`/debts/${debt.id}`)}
      className="group flex flex-col gap-3.5 p-4 sm:p-5"
    >
      {/* Header: Name, Counterparty & Status */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shadow-clay-pressed shrink-0 ${
              isPayable
                ? "bg-clay-expense/15 text-clay-expense"
                : "bg-clay-income/15 text-clay-income"
            }`}
          >
            <DebtIcon size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-baloo font-bold text-sm sm:text-base text-clay-text truncate">
              {debt.name}
            </h3>
            <div className="flex items-center gap-1.5 text-xs text-clay-text-muted mt-0.5">
              <HandshakeIcon size={13} className="shrink-0" />
              <span className="truncate">{debt.counterparty}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Badge type={statusBadgeType[debt.status] || "primary"}>
            {statusLabel}
          </Badge>
          <ChevronRightIcon
            size={18}
            className="text-clay-text-muted transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </div>
      </div>

      {/* Financial Numbers Banner */}
      <div className="grid grid-cols-2 gap-2.5 bg-clay-bg/75 p-3 rounded-clay-sm border border-clay-highlight/40">
        <div>
          <span className="text-[11px] font-bold text-clay-text-muted block">
            {t("debts.card.remaining")}
          </span>
          <span
            className={`font-nunito font-extrabold text-sm sm:text-base ${
              isPayable ? "text-clay-expense" : "text-clay-income"
            }`}
          >
            {formatCurrency(remaining, "VND")}
          </span>
        </div>
        <div>
          <span className="text-[11px] font-bold text-clay-text-muted block">
            {t("debts.card.original")}
          </span>
          <span className="font-nunito font-bold text-xs sm:text-sm text-clay-text">
            {formatCurrency(principal, "VND")}
          </span>
        </div>
      </div>

      {/* Progress & Method Info */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-clay-text-muted text-[11px] font-semibold truncate max-w-[65%]">
            {methodLabel}
          </span>
          <span className="font-nunito font-bold text-clay-primary text-[11px]">
            {t("debts.card.paidPercent", { percent: progressPercent })}
          </span>
        </div>
        <ProgressBar
          value={progressPercent}
          type={isPayable ? "primary" : "income"}
          height="h-2.5"
        />
      </div>

      {/* Footer Info: Rate, Term & Next Due */}
      <div className="flex items-center justify-between pt-2 border-t border-clay-text-muted/10 text-xs text-clay-text-muted">
        <div className="font-nunito">
          <span>
            {t("debts.card.ratePerYear", { rate: Number(debt.annualInterestRate) })}
          </span>
          <span className="mx-1.5">•</span>
          <span>
            {debt.termMonths} {t("debts.card.months")}
          </span>
        </div>

        {debt.metrics?.nextDueDate && (
          <div className="font-semibold text-clay-text">
            <span>{t("debts.card.nextDue")} </span>
            <span className="text-clay-primary font-nunito">{formatDate(debt.metrics.nextDueDate)}</span>
          </div>
        )}
      </div>
    </Card>
  );
};
