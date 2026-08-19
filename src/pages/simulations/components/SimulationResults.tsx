import React from "react";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/i18n";
import { GoalImpactStatus, SimulationResult } from "@/types/simulation";

interface SimulationResultsProps {
  result: SimulationResult;
}

const goalStatusType: Readonly<Record<GoalImpactStatus, BadgeType>> = {
  ON_TRACK: "income",
  ACCELERATED: "income",
  DELAYED: "warning",
  UNACHIEVABLE: "expense",
};

export const SimulationResults: React.FC<SimulationResultsProps> = ({ result }) => {
  const { t, formatCurrency } = useI18n();
  const netDifference = Number(result.summary.netDelta);
  const baselineFinal = Number(result.summary.baselineEndBalance);
  const simulatedFinal = Number(result.summary.simulatedEndBalance);

  return (
    <div className="space-y-4 pt-2">
      <Card className="space-y-4 border-2 border-clay-primary/30 p-5 shadow-clay-raised">
        <div className="flex items-center justify-between gap-3">
          <span className="clay-caption text-[10px] font-bold uppercase tracking-wider">
            {t("simulations.simulationOutcome")}
          </span>
          <Badge type={netDifference >= 0 ? "income" : "expense"} className="text-xs">
            {formatCurrency(netDifference, result.currency)}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-clay-sm border border-clay-border/40 bg-clay-bg p-3.5 shadow-clay-pressed">
            <span className="block text-[11px] font-medium text-clay-text-muted">
              {t("simulations.baselineBalance")}
            </span>
            <p className="mt-0.5 text-sm font-bold text-clay-text">
              {formatCurrency(baselineFinal, result.currency)}
            </p>
          </div>
          <div className="rounded-clay-sm border border-clay-border/40 bg-clay-bg p-3.5 shadow-clay-pressed">
            <span className="block text-[11px] font-medium text-clay-text-muted">
              {t("simulations.simulatedBalance")}
            </span>
            <p className={`mt-0.5 text-sm font-bold ${simulatedFinal >= 0 ? "text-clay-income" : "text-clay-expense"}`}>
              {formatCurrency(simulatedFinal, result.currency)}
            </p>
          </div>
        </div>

        {result.summary.isDeficitProjected && (
          <div className="rounded-clay-sm border border-clay-expense/30 bg-clay-expense-soft p-3.5">
            <span className="block text-xs font-bold text-clay-expense">
              {t("simulations.deficitAlertTitle")}
            </span>
            <p className="mt-0.5 text-[11px] font-medium text-clay-expense">
              {t("simulations.deficitMonth", { month: result.summary.minimumBalanceMonth })}
            </p>
          </div>
        )}

        {result.goalImpacts.length > 0 && (
          <div className="space-y-2 border-t border-clay-border/40 pt-3">
            <span className="block text-xs font-bold text-clay-text">
              {t("simulations.goalImpactsTitle")}
            </span>
            <div className="space-y-1.5">
              {result.goalImpacts.map((goal) => (
                <div
                  key={goal.goalId}
                  className="flex items-center justify-between gap-3 rounded-clay-sm border border-clay-border/30 bg-clay-bg p-2.5 text-xs shadow-clay-pressed"
                >
                  <span className="min-w-0 truncate font-medium text-clay-text">{goal.goalName}</span>
                  <Badge type={goalStatusType[goal.status]} className="flex-none text-[10px]">
                    {goal.status === "DELAYED" && goal.delayMonths !== null
                      ? t("simulations.goalDelayed", { months: goal.delayMonths })
                      : t(`simulations.goalStatus.${goal.status}`)}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card className="space-y-3 p-4">
        <h4 className="font-baloo text-xs font-bold text-clay-text">
          {t("simulations.monthlyTrajectoryTitle")}
        </h4>
        <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {result.monthlyComparison.map((point) => {
            const netFlow = Number(point.simulatedNetFlow);
            return (
              <div
                key={point.monthDate}
                className="flex items-center justify-between rounded-clay-sm border border-clay-border/30 bg-clay-bg px-3 py-2 text-[11px] shadow-clay-pressed"
              >
                <span className="font-medium text-clay-text-muted">
                  {t("simulations.monthNumber", { month: point.monthIndex })}
                </span>
                <div className="text-right">
                  <span className="font-bold text-clay-text">
                    {formatCurrency(Number(point.simulatedBalance), result.currency)}
                  </span>
                  <span className={`block text-[10px] font-semibold ${netFlow >= 0 ? "text-clay-income" : "text-clay-expense"}`}>
                    {formatCurrency(netFlow, result.currency)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
