import React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ExecuteQueryResult, QueryAST } from "@/types/query";
import { useI18n } from "@/i18n";
import { formatBusinessDate } from "@/lib/business-time";
import { getCategoryDisplayName } from "@/lib/category-format";

interface QueryResultCardProps {
  result: ExecuteQueryResult;
  ast?: QueryAST;
}

export const QueryResultCard: React.FC<QueryResultCardProps> = ({ result, ast }) => {
  const { t, formatCurrency, intlLocale } = useI18n();

  const total = parseFloat(result.totalValue);
  const avg = parseFloat(result.average);

  return (
    <div className="space-y-4 pt-2">
      {/* Summary Header Card */}
      <Card className="space-y-4 border-2 border-clay-primary/30 p-5 shadow-clay-raised">
        <div className="flex items-center justify-between">
          <Badge type="primary" className="text-xs">
            {result.timeRangeDescription}
          </Badge>
          <span className="text-xs text-clay-text-muted font-medium">
            {result.count} {t("query.transactionsCount")}
          </span>
        </div>

        <div className="bg-clay-bg p-4 rounded-clay-sm border border-clay-border/40 shadow-clay-pressed space-y-1">
          <span className="text-[11px] text-clay-text-muted font-medium block">{t("query.totalAmount")}</span>
          <h2 className="clay-title-h2 text-clay-primary font-baloo">
            {formatCurrency(total, result.currency)}
          </h2>
          <p className="text-xs text-clay-text-muted font-medium">
            {t("query.average")}: {formatCurrency(avg, result.currency)} / {t("query.tx")}
          </p>
        </div>

        <p className="text-xs text-clay-text leading-relaxed bg-clay-bg p-3.5 rounded-clay-sm border border-clay-border/30 shadow-clay-pressed">
          {result.summary}
        </p>

        {/* AST Filter Tags */}
        {ast && (
          <div className="pt-2 border-t border-clay-border/30 flex flex-wrap gap-1.5">
            <span className="text-[10px] bg-clay-surface px-2.5 py-1 rounded-full border border-clay-border/40 text-clay-text-muted font-mono shadow-clay-pressed">
              {t("query.astType")}: {ast.transactionType}
            </span>
            <span className="text-[10px] bg-clay-surface px-2.5 py-1 rounded-full border border-clay-border/40 text-clay-text-muted font-mono shadow-clay-pressed">
              {t("query.astAggregation")}: {ast.aggregation}
            </span>
            {ast.groupBy !== "NONE" && (
              <span className="text-[10px] bg-clay-surface px-2.5 py-1 rounded-full border border-clay-border/40 text-clay-text-muted font-mono shadow-clay-pressed">
                {t("query.astGroupBy")}: {ast.groupBy}
              </span>
            )}
          </div>
        )}
      </Card>

      {/* Groups Breakdown (if GroupBy requested) */}
      {result.groups && result.groups.length > 0 && (
        <Card className="space-y-3 p-4">
          <h4 className="font-bold text-clay-text text-xs font-baloo">
            {t("query.breakdownTitle")}
          </h4>
          <div className="space-y-2">
            {result.groups.map((g) => (
              <div
                key={g.key}
                className="flex items-center justify-between p-3 rounded-clay-sm bg-clay-bg border border-clay-border/40 text-xs shadow-clay-pressed"
              >
                <div>
                  <span className="font-bold text-clay-text block">{g.label}</span>
                  <span className="text-[10px] text-clay-text-muted">{g.count} {t("query.tx")}</span>
                </div>
                <span className="font-bold text-clay-primary text-sm">
                  {formatCurrency(parseFloat(g.total), result.currency)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Items List */}
      {result.items && result.items.length > 0 && (
        <Card className="space-y-3 p-4">
          <h4 className="font-bold text-clay-text text-xs font-baloo">
            {t("query.detailedItemsTitle")} ({result.items.length})
          </h4>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {result.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 rounded-clay-sm bg-clay-bg border border-clay-border/30 text-xs shadow-clay-pressed"
              >
                <div>
                  <span className="font-semibold text-clay-text block">
                    {item.description || getCategoryDisplayName({ name: item.categoryName }, t)}
                  </span>
                  <span className="text-[10px] text-clay-text-muted">
                    {formatBusinessDate(item.date, intlLocale, { day: "2-digit", month: "2-digit", year: "numeric" })} • {item.walletName}
                  </span>
                </div>
                <span className={`font-bold ${item.type === "EXPENSE" ? "text-clay-expense" : "text-clay-income"}`}>
                  {formatCurrency(parseFloat(item.amount), result.currency)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
