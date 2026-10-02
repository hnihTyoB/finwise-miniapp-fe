import React from "react";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useI18n } from "@/i18n";
import { SavingGoal, SavingGoalStatus } from "@/types/saving-goal";

interface SavingGoalCardProps {
  goal: SavingGoal;
  onClick: () => void;
}

const statusStyle: Record<SavingGoalStatus, BadgeType> = {
  ACTIVE: "primary",
  PAUSED: "warning",
  COMPLETED: "income",
};

export const SavingGoalCard: React.FC<SavingGoalCardProps> = ({ goal, onClick }) => {
  const { formatCurrency, formatDate, formatNumber, t } = useI18n();

  const progressObj = goal.progress || {
    savedAmount: (goal as any).currentAmount || "0",
    remainingAmount: String(Math.max(0, Number(goal.targetAmount || 0) - Number((goal as any).currentAmount || 0))),
    progressPercentage: String((goal as any).progressPercentage || 0),
    contributionCount: 0,
    lastContributionAt: null,
    daysRemaining: 0,
    isOverdue: false,
  };

  const progress = Number(progressObj.progressPercentage);
  const isOverdue = Boolean(progressObj.isOverdue);
  const progressType: BadgeType = goal.status === "COMPLETED"
    ? "income"
    : isOverdue
      ? "expense"
      : goal.status === "PAUSED" ? "warning" : "primary";

  return (
    <Card
      hoverable
      role="button"
      tabIndex={0}
      className={`p-5 ${goal.isArchived ? "opacity-70" : ""}`}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
    >
      <div className="flex items-start gap-3">
        <CategoryArtwork icon={goal.icon || "gift"} color={goal.color || "#8B7CF6"} archived={goal.isArchived} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-baloo text-lg font-bold text-clay-text">{goal.name}</h3>
            {goal.isArchived && <Badge type="info">{t("common.archived")}</Badge>}
          </div>
          <p className="font-nunito text-xs font-semibold text-clay-text-muted">
            {t("savingGoal.dueDate", { date: formatDate(goal.targetDate, { day: "2-digit", month: "2-digit", year: "numeric" }) })}
          </p>
          {isOverdue && <p className="mt-1 font-nunito text-xs font-bold text-clay-expense">{t("savingGoal.overdue")}</p>}
        </div>
        <Badge type={statusStyle[goal.status]}>{t(`savingGoal.status.${goal.status.toLowerCase()}`)}</Badge>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-clay-sm bg-clay-bg p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("savingGoal.target")}</p>
          <p className="mt-1 truncate font-baloo text-sm font-bold text-clay-text">{formatCurrency(Number(goal.targetAmount), goal.currency)}</p>
        </div>
        <div className="rounded-clay-sm bg-clay-income/10 p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("savingGoal.saved")}</p>
          <p className="mt-1 truncate font-baloo text-sm font-bold text-clay-income">{formatCurrency(Number(progressObj.savedAmount), goal.currency)}</p>
        </div>
        <div className="rounded-clay-sm bg-clay-warning/10 p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("savingGoal.remaining")}</p>
          <p className="mt-1 truncate font-baloo text-sm font-bold text-clay-warning">{formatCurrency(Number(progressObj.remainingAmount), goal.currency)}</p>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="font-nunito text-xs font-bold text-clay-text-muted">{t("savingGoal.progress")}</span>
          <span className={`font-baloo text-base font-bold ${isOverdue ? "text-clay-expense" : goal.status === "COMPLETED" ? "text-clay-income" : "text-clay-text"}`}>
            {formatNumber(progress, { maximumFractionDigits: 1 })}%
          </span>
        </div>
        <ProgressBar value={progress} type={progressType} />
      </div>
    </Card>
  );
};
