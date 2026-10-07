import React, { useState } from "react";
import { useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import {
  AIAssistantIcon,
  AlertTriangleIcon,
  BudgetIcon,
  ChevronRightIcon,
  NotificationIcon,
  ReportIcon,
  SavingGoalIcon,
} from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { useAIInsights, useAIRecommendations } from "@/hooks/use-ai-assistant";
import { FinWiseNavigationState } from "@/lib/navigation-state";
import {
  AIAnalysisScope,
  AIFocusArea,
  AIRecommendationPriority,
  PriorityLevel,
  SeverityLevel,
  TrendDirection,
} from "@/types/ai";
import { AISkeleton } from "./AISkeleton";
import { AIErrorState } from "./AIErrorState";

type AIInsightsTab = NonNullable<FinWiseNavigationState["insightsTab"]>;

interface AIInsightsViewProps {
  initialActiveTab?: AIInsightsTab;
  analysisScope?: AIAnalysisScope;
  navigationState?: FinWiseNavigationState | null;
}

export const AIInsightsView: React.FC<AIInsightsViewProps> = ({
  initialActiveTab = "insights",
  analysisScope,
  navigationState,
}) => {
  const navigate = useNavigate();
  const { t, formatCurrency } = useI18n();

  const [focus, setFocus] = useState<AIFocusArea>("ALL");
  const [priority, setPriority] = useState<AIRecommendationPriority>("BALANCED");
  const [activeTab, setActiveTab] = useState<AIInsightsTab>(initialActiveTab);

  const selectTab = (nextTab: AIInsightsTab) => {
    setActiveTab(nextTab);
    navigate("/ai-assistant", {
      replace: true,
      state: {
        ...navigationState,
        tab: "insights",
        insightsTab: nextTab,
      } satisfies FinWiseNavigationState,
    });
  };

  const insightsQuery = useAIInsights(
    { ...analysisScope, focus },
    activeTab === "insights"
  );
  const recommendationsQuery = useAIRecommendations(
    { ...analysisScope, priority },
    activeTab === "recommendations"
  );

  const isLoading = activeTab === "insights" ? insightsQuery.isLoading : recommendationsQuery.isLoading;
  const isError = activeTab === "insights" ? insightsQuery.isError : recommendationsQuery.isError;
  const error = activeTab === "insights" ? insightsQuery.error : recommendationsQuery.error;

  const insights = insightsQuery.data?.data;
  const recs = recommendationsQuery.data?.data;
  const trends = Array.isArray(insights?.trends) ? insights.trends : [];
  const anomalies = Array.isArray(insights?.anomalies) ? insights.anomalies : [];
  const recommendations = Array.isArray(insights?.recommendations) ? insights.recommendations : [];
  const budgetRecommendations = Array.isArray(recs?.budgetRecommendations) ? recs.budgetRecommendations : [];
  const savingRecommendations = Array.isArray(recs?.savingRecommendations) ? recs.savingRecommendations : [];
  const actions = Array.isArray(recs?.actions) ? recs.actions : [];

  const insightsHasItems = Boolean(
    insights &&
      (trends.length > 0 ||
        anomalies.length > 0 ||
        recommendations.length > 0)
  );
  const recommendationsHaveItems = Boolean(
    recs &&
      (budgetRecommendations.length > 0 ||
        savingRecommendations.length > 0 ||
        actions.length > 0)
  );

  const getTrendBadge = (direction: TrendDirection) => {
    return (
      <span className="shrink-0 rounded-full border border-clay-info/30 bg-clay-info/15 px-2.5 py-0.5 text-xs font-bold text-clay-info">
        {t(`ai.insights.trendDirection.${direction}`)}
      </span>
    );
  };

  const getSeverityBadge = (severity: SeverityLevel) => {
    switch (severity) {
      case "HIGH":
        return <span className="shrink-0 rounded-full bg-clay-expense px-2.5 py-0.5 text-xs font-bold text-clay-on-status shadow-clay-raised">{t("ai.insights.severity.HIGH")}</span>;
      case "MEDIUM":
        return <span className="shrink-0 rounded-full bg-clay-warning px-2.5 py-0.5 text-xs font-bold text-clay-on-status shadow-clay-raised">{t("ai.insights.severity.MEDIUM")}</span>;
      default:
        return <span className="shrink-0 rounded-full border border-clay-info/30 bg-clay-info/20 px-2.5 py-0.5 text-xs font-bold text-clay-info">{t("ai.insights.severity.LOW")}</span>;
    }
  };

  const getPriorityBadge = (priorityLevel: PriorityLevel) => {
    const className = priorityLevel === "HIGH"
      ? "bg-clay-expense text-clay-on-status"
      : priorityLevel === "MEDIUM"
        ? "bg-clay-warning text-clay-on-status"
        : "border border-clay-info/30 bg-clay-info/20 text-clay-info";

    return (
      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${className}`}>
        {t(`ai.insights.priorityLevel.${priorityLevel}`)}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* AI Accuracy Disclaimer Notice */}
      <div className="flex items-center gap-2 rounded-xl border border-clay-warning/30 bg-clay-warning/10 p-2.5 px-3 text-left">
        <AlertTriangleIcon size={15} className="shrink-0 text-clay-warning" />
        <p className="font-nunito text-[11px] text-clay-text-muted leading-tight">
          {t("ai.insights.disclaimer")}
        </p>
      </div>

      {/* Sub-tab switcher */}
      <div
        className="flex rounded-clay border border-clay-highlight/30 bg-clay-bg p-1 shadow-clay-pressed"
        role="tablist"
        aria-label={t("ai.insights.tabsLabel")}
      >
        <button
          id="ai-insights-tab-analysis"
          type="button"
          role="tab"
          aria-selected={activeTab === "insights"}
          aria-controls="ai-insights-panel"
          className={`flex-1 rounded-clay-sm px-2 py-2 text-xs font-bold transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-clay-primary/35 ${
            activeTab === "insights"
              ? "bg-clay-primary text-clay-on-primary shadow-clay-raised"
              : "text-clay-text-muted hover:text-clay-text"
          }`}
          onClick={() => selectTab("insights")}
        >
          {t("ai.insights.analysisTab")}
        </button>
        <button
          id="ai-insights-tab-recommendations"
          type="button"
          role="tab"
          aria-selected={activeTab === "recommendations"}
          aria-controls="ai-recommendations-panel"
          className={`flex-1 rounded-clay-sm px-2 py-2 text-xs font-bold transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-clay-primary/35 ${
            activeTab === "recommendations"
              ? "bg-clay-primary text-clay-on-primary shadow-clay-raised"
              : "text-clay-text-muted hover:text-clay-text"
          }`}
          onClick={() => selectTab("recommendations")}
        >
          {t("ai.insights.recommendationsTab")}
        </button>
      </div>

      {/* Filter Select Controls */}
      <Card className="p-3 border border-clay-highlight/40">
        {activeTab === "insights" ? (
          <Select
            label={t("ai.insights.focus")}
            value={focus}
            onChange={(e) => setFocus(e.target.value as AIFocusArea)}
            options={[
              { value: "ALL", label: t("ai.insights.focusOptions.ALL") },
              { value: "SPENDING", label: t("ai.insights.focusOptions.SPENDING") },
              { value: "INCOME", label: t("ai.insights.focusOptions.INCOME") },
              { value: "CASH_FLOW", label: t("ai.insights.focusOptions.CASH_FLOW") },
            ]}
          />
        ) : (
          <Select
            label={t("ai.insights.priority")}
            value={priority}
            onChange={(e) => setPriority(e.target.value as AIRecommendationPriority)}
            options={[
              { value: "BALANCED", label: t("ai.insights.priorityOptions.BALANCED") },
              { value: "REDUCE_SPENDING", label: t("ai.insights.priorityOptions.REDUCE_SPENDING") },
              { value: "GROW_SAVINGS", label: t("ai.insights.priorityOptions.GROW_SAVINGS") },
            ]}
          />
        )}
      </Card>

      {/* Loading State */}
      {isLoading && <AISkeleton rows={4} />}

      {/* Error State */}
      {isError && (
        <AIErrorState
          error={error}
          onRetry={() => {
            if (activeTab === "insights") insightsQuery.refetch();
            else recommendationsQuery.refetch();
          }}
        />
      )}

      {/* Insights Content */}
      {!isLoading && !isError && activeTab === "insights" && insights && (
        <div
          id="ai-insights-panel"
          className="flex flex-col gap-4"
          role="tabpanel"
          aria-labelledby="ai-insights-tab-analysis"
        >
          {/* Summary Card */}
          <Card className="p-5 border-l-4 border-l-clay-primary">
            <h3 className="mb-1 flex items-center gap-2 font-baloo text-base font-bold text-clay-primary">
              <ReportIcon size={18} aria-hidden="true" />
              {t("ai.insights.title")}
            </h3>
            <p className="font-nunito text-xs text-clay-text leading-relaxed whitespace-pre-wrap">
              {insights.summary}
            </p>
          </Card>

          {/* Spending Trends Section */}
          {trends.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="font-baloo text-sm font-bold text-clay-text px-1">
                {t("ai.insights.sections.trends")}
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {trends.map((trend, i) => (
                  <Card key={i} className="p-4 border border-clay-highlight/30">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <h5 className="min-w-0 break-words font-nunito text-sm font-bold text-clay-text">{trend.title}</h5>
                      {getTrendBadge(trend.direction)}
                    </div>
                    <p className="font-nunito text-xs text-clay-text-muted mb-2">{trend.description}</p>
                    <div className="flex items-start gap-2 rounded-clay-sm border border-clay-primary/20 bg-clay-bg p-2 text-[11px] font-semibold text-clay-primary">
                      <ReportIcon size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                      <span>{trend.evidence}</span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Anomalies Section */}
          {anomalies.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="font-baloo text-sm font-bold text-clay-text px-1">
                {t("ai.insights.sections.anomalies")}
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {anomalies.map((item, i) => (
                  <Card key={i} className="p-4 border-l-4 border-l-clay-warning">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <h5 className="min-w-0 break-words font-nunito text-sm font-bold text-clay-text">{item.title}</h5>
                      {getSeverityBadge(item.severity)}
                    </div>
                    <p className="font-nunito text-xs text-clay-text-muted mb-2">{item.description}</p>
                    <div className="flex items-start gap-2 rounded-clay-sm border border-clay-warning/30 bg-clay-warning/10 p-2 text-[11px] font-semibold text-clay-text">
                      <NotificationIcon size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-clay-warning" />
                      <span>{item.evidence}</span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Improvement Recommendations Section */}
          {recommendations.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="flex items-center gap-2 px-1 font-baloo text-sm font-bold text-clay-text">
                <AIAssistantIcon size={17} aria-hidden="true" className="text-clay-primary" />
                {t("ai.insights.sections.recommendations")}
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {recommendations.map((recommendation, index) => (
                  <Card key={index} className="p-4 border border-clay-highlight/30">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <h5 className="min-w-0 font-nunito text-sm font-bold text-clay-text">
                        {recommendation.title}
                      </h5>
                      {getPriorityBadge(recommendation.priority)}
                    </div>
                    <p className="font-nunito text-xs text-clay-text-muted">
                      {recommendation.description}
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {!insightsHasItems && (
            <Card className="p-5 text-center">
              <p className="font-nunito text-sm font-bold text-clay-text">{t("ai.insights.empty")}</p>
              <p className="mt-1 font-nunito text-xs text-clay-text-muted">{t("ai.insights.emptyHint")}</p>
            </Card>
          )}
        </div>
      )}

      {/* Recommendations Content */}
      {!isLoading && !isError && activeTab === "recommendations" && recs && (
        <div
          id="ai-recommendations-panel"
          className="flex flex-col gap-4"
          role="tabpanel"
          aria-labelledby="ai-insights-tab-recommendations"
        >
          {/* Summary Card */}
          <Card className="p-5 border-l-4 border-l-clay-income">
            <h3 className="mb-1 flex items-center gap-2 font-baloo text-base font-bold text-clay-income">
              <AIAssistantIcon size={18} aria-hidden="true" />
              {t("ai.insights.sections.recommendations")}
            </h3>
            <p className="font-nunito text-xs text-clay-text leading-relaxed whitespace-pre-wrap">
              {recs.summary}
            </p>
          </Card>

          {/* Budget Recommendations */}
          {budgetRecommendations.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="flex items-center gap-2 px-1 font-baloo text-sm font-bold text-clay-text">
                <BudgetIcon size={17} aria-hidden="true" />
                {t("ai.insights.sections.budgetRecs")}
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {budgetRecommendations.map((bRec, i) => (
                  <Card key={i} className="p-4 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 break-words font-nunito text-sm font-bold text-clay-text">
                        {bRec.categoryName || t("common.default")}
                      </span>
                      <span className="break-words text-right font-baloo text-sm font-bold text-clay-primary">
                        {formatCurrency(Number(bRec.suggestedLimit), bRec.currency)}
                      </span>
                    </div>
                    <p className="font-nunito text-xs text-clay-text-muted">{bRec.rationale}</p>
                    <Button
                      variant="secondary"
                      className="mt-1 gap-1 self-end px-3 py-1 text-xs font-bold"
                      onClick={() => navigate("/budgets", {
                        state: { fromAIRecommendations: true } satisfies FinWiseNavigationState,
                      })}
                    >
                      {t("ai.insights.applyBudget")}
                      <ChevronRightIcon size={14} aria-hidden="true" />
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Saving Goal Recommendations */}
          {savingRecommendations.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="flex items-center gap-2 px-1 font-baloo text-sm font-bold text-clay-text">
                <SavingGoalIcon size={17} aria-hidden="true" />
                {t("ai.insights.sections.savingRecs")}
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {savingRecommendations.map((sRec, i) => (
                  <Card key={i} className="p-4 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 break-words font-nunito text-sm font-bold text-clay-text">
                        {sRec.goalName || t("home.savingGoals")}
                      </span>
                      <span className="break-words text-right font-baloo text-sm font-bold text-clay-income">
                        +{formatCurrency(Number(sRec.suggestedMonthlyContribution), sRec.currency)}/{t("reminder.frequencyOption.MONTHLY").toLowerCase()}
                      </span>
                    </div>
                    <p className="font-nunito text-xs text-clay-text-muted">{sRec.rationale}</p>
                    <Button
                      variant="secondary"
                      className="mt-1 gap-1 self-end px-3 py-1 text-xs font-bold"
                      onClick={() => navigate("/saving-goals", {
                        state: { fromAIRecommendations: true } satisfies FinWiseNavigationState,
                      })}
                    >
                      {t("ai.insights.applySaving")}
                      <ChevronRightIcon size={14} aria-hidden="true" />
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Priority Actions */}
          {actions.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="flex items-center gap-2 px-1 font-baloo text-sm font-bold text-clay-text">
                <NotificationIcon size={17} aria-hidden="true" className="text-clay-primary" />
                {t("ai.insights.sections.actionRecs")}
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {actions.map((action, index) => (
                  <Card key={index} className="p-4 border border-clay-highlight/30">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <h5 className="min-w-0 font-nunito text-sm font-bold text-clay-text">
                        {action.title}
                      </h5>
                      {getPriorityBadge(action.priority)}
                    </div>
                    <p className="font-nunito text-xs text-clay-text-muted">{action.description}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {!recommendationsHaveItems && (
            <Card className="p-5 text-center">
              <p className="font-nunito text-sm font-bold text-clay-text">{t("ai.insights.empty")}</p>
              <p className="mt-1 font-nunito text-xs text-clay-text-muted">{t("ai.insights.emptyHint")}</p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
