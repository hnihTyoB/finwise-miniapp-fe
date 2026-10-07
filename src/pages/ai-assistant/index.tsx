import React, { useState } from "react";
import { Header, Page, useLocation, useNavigate } from "zmp-ui";
import { Card } from "@/components/ui/Card";
import {
  AIAssistantIcon,
  IconGradients,
  InfoIcon,
} from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { safeStorage } from "@/lib/storage";
import { FinWiseNavigationState, isFromReports } from "@/lib/navigation-state";
import { AIChatView } from "./components/AIChatView";
import { AIInsightsView } from "./components/AIInsightsView";
import { AIDisclaimerModal } from "./components/AIDisclaimerModal";

type AITab = "chat" | "insights";

const AI_DISCLAIMER_KEY = "finwise.aiDisclaimerAcknowledged";

const AIAssistantPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();

  const [isDisclaimerOpen, setIsDisclaimerOpen] = useState<boolean>(() => {
    return safeStorage.getItem(AI_DISCLAIMER_KEY) !== "true";
  });

  const handleCloseDisclaimer = () => {
    safeStorage.setItem(AI_DISCLAIMER_KEY, "true");
    setIsDisclaimerOpen(false);
  };

  const navigationState = location.state as FinWiseNavigationState | null;
  const initialTab: AITab = navigationState?.tab === "insights" ? "insights" : "chat";
  const [activeTab, setActiveTab] = useState<AITab>(initialTab);
  const [visitedTabs, setVisitedTabs] = useState<Set<AITab>>(() => new Set([initialTab]));

  const selectTab = (nextTab: AITab) => {
    setActiveTab(nextTab);
    setVisitedTabs((current) => {
      if (current.has(nextTab)) return current;
      const next = new Set(current);
      next.add(nextTab);
      return next;
    });
    navigate("/ai-assistant", {
      replace: true,
      state: { ...navigationState, tab: nextTab } satisfies FinWiseNavigationState,
    });
  };

  return (
    <Page className="page">
      <Header
        title={t("ai.shortHeader")}
        showBackIcon
        onBackClick={() => isFromReports(navigationState) ? navigate(-1) : navigate("/")}
      />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-4xl flex-col gap-4 px-0 pb-12 sm:px-4">
        {/* Claymorphism Hero Card */}
        <Card className="relative overflow-hidden !bg-clay-primary p-5 !text-clay-on-primary shadow-clay-raised">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-clay-highlight/20" />
          <div className="absolute -bottom-10 left-1/2 h-28 w-28 rounded-full bg-clay-info/20" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-clay bg-clay-surface text-clay-primary shadow-clay-raised">
                <AIAssistantIcon size={28} />
              </div>
              <div className="min-w-0">
                <h1 className="font-baloo text-xl font-bold leading-tight sm:text-2xl truncate">
                  {t("ai.header")}
                </h1>
                <p className="mt-0.5 font-nunito text-xs text-clay-on-primary/80 line-clamp-1">
                  {t("ai.subtitle")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsDisclaimerOpen(true)}
              className="shrink-0 flex items-center gap-1.5 rounded-full bg-clay-surface/20 hover:bg-clay-surface/30 px-3 py-1.5 text-xs font-bold text-clay-on-primary backdrop-blur-sm transition-all focus:outline-none focus:ring-2 focus:ring-white/40 active:scale-95"
              title={t("ai.disclaimer.title")}
            >
              <InfoIcon size={14} />
              <span className="hidden sm:inline">{t("ai.disclaimer.button")}</span>
            </button>
          </div>
        </Card>

        {/* Tab Switcher */}
        <div
          className="flex rounded-clay bg-clay-surface p-1 shadow-clay-raised border border-clay-highlight/40"
          role="tablist"
          aria-label={t("ai.tabs.label")}
        >
          {(
            [
              { key: "chat", label: t("ai.tabs.chat") },
              { key: "insights", label: t("ai.tabs.insights") },
            ] as const
          ).map((tab) => (
              <button
                key={tab.key}
                id={`ai-tab-${tab.key}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                aria-controls={`ai-panel-${tab.key}`}
                className={`flex min-w-0 flex-1 items-center justify-center rounded-clay-sm px-1 py-2.5 text-xs font-bold transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-clay-primary/35 ${
                  activeTab === tab.key
                    ? "bg-clay-primary text-clay-on-primary shadow-clay-raised"
                    : "text-clay-text-muted hover:text-clay-text"
                }`}
                onClick={() => selectTab(tab.key)}
              >
                <span className="truncate">{tab.label}</span>
              </button>
          ))}
        </div>

        {/* Tab View Container */}
        {visitedTabs.has("chat") && (
          <div
            id="ai-panel-chat"
            className={activeTab === "chat" ? "mt-1" : "hidden"}
            role="tabpanel"
            aria-labelledby="ai-tab-chat"
          >
            <AIChatView onOpenDisclaimer={() => setIsDisclaimerOpen(true)} />
          </div>
        )}
        {visitedTabs.has("insights") && (
          <div
            id="ai-panel-insights"
            className={activeTab === "insights" ? "mt-1" : "hidden"}
            role="tabpanel"
            aria-labelledby="ai-tab-insights"
          >
            <AIInsightsView
              initialActiveTab={navigationState?.insightsTab || "insights"}
              analysisScope={navigationState?.analysisScope}
              navigationState={navigationState}
            />
          </div>
        )}
      </main>

      {/* AI Accuracy Disclaimer Modal */}
      <AIDisclaimerModal
        isOpen={isDisclaimerOpen}
        onClose={handleCloseDisclaimer}
      />
    </Page>
  );
};

export default AIAssistantPage;
