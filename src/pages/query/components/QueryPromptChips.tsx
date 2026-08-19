import React from "react";
import { useI18n } from "@/i18n";

interface QueryPromptChipsProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

const SAMPLE_PROMPT_KEYS = ["totalExpense", "foodExpense", "largeExpense", "lastMonthIncome", "byCategory", "byWallet"] as const;

export const QueryPromptChips: React.FC<QueryPromptChipsProps> = ({ onSelectPrompt, disabled }) => {
  const { t } = useI18n();

  return (
    <div className="space-y-2">
      <span className="text-[10px] font-bold text-clay-text-muted uppercase tracking-wider block">
        {t("query.suggestedPrompts")}
      </span>
      <div className="flex flex-wrap gap-2">
        {SAMPLE_PROMPT_KEYS.map((key) => {
          const prompt = t(`query.prompts.${key}`);
          return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onSelectPrompt(prompt)}
            className="rounded-clay-sm border border-clay-border/50 bg-clay-surface px-3 py-1.5 text-xs font-medium text-clay-text shadow-clay-raised transition-all duration-200 ease-in-out hover:bg-clay-primary-soft hover:shadow-clay-hover active:translate-y-[2px] active:shadow-clay-pressed disabled:cursor-not-allowed disabled:opacity-50"
          >
            {prompt}
          </button>
          );
        })}
      </div>
    </div>
  );
};
