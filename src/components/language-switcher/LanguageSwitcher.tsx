import React from "react";
import { useI18n } from "@/i18n";

export const LanguageSwitcher: React.FC = () => {
  const { locale, t, toggleLocale } = useI18n();

  return (
    <button
      type="button"
      aria-label={t("language.switchTo")}
      title={t("language.switchTo")}
      onClick={toggleLocale}
      className="inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-clay-border bg-clay-surface px-2 font-baloo text-xs font-bold text-clay-primary shadow-clay-raised transition-all duration-200 ease-in-out active:shadow-clay-pressed focus:outline-none focus:ring-2 focus:ring-clay-primary/35"
    >
      {locale === "vi" ? "VI" : "EN"}
    </button>
  );
};
