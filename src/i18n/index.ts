import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { normalizeDateTimeFormatOptions } from "@/lib/date-format";
import { safeStorage } from "@/lib/storage";
import en from "./locales/en.json";
import vi from "./locales/vi.json";

export type TranslationParams = Record<string, string | number>;
export type TranslationFunction = (key: string, params?: TranslationParams) => string;

const LOCALE_STORAGE_KEY = "finwise.locale";
const resources = {
  vi: { messages: vi, intlLocale: "vi-VN" },
  en: { messages: en, intlLocale: "en-US" },
} as const;
export type Locale = keyof typeof resources;
const supportedLocales = Object.keys(resources) as Locale[];

interface I18nContextValue {
  locale: Locale;
  intlLocale: string;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: TranslationFunction;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (value: number, currency: string) => string;
  formatDate: (value: string | number | Date, options?: Intl.DateTimeFormatOptions) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readStoredLocale(): Locale {
  const stored = safeStorage.getItem(LOCALE_STORAGE_KEY);
  return stored && stored in resources ? stored as Locale : "vi";
}

function resolveTranslation(locale: Locale, key: string): string {
  const value = key.split(".").reduce<unknown>((current, segment) => {
    if (current && typeof current === "object" && segment in current) {
      return (current as Record<string, unknown>)[segment];
    }
    return undefined;
  }, resources[locale].messages);

  if (typeof value === "string") return value;
  if (locale !== "vi") return resolveTranslation("vi", key);
  return key;
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);
  const intlLocale = resources[locale].intlLocale;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    safeStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
  }, []);

  const toggleLocale = useCallback(() => {
    const currentIndex = supportedLocales.indexOf(locale);
    setLocale(supportedLocales[(currentIndex + 1) % supportedLocales.length]);
  }, [locale, setLocale]);

  const t = useCallback<TranslationFunction>((key, params) => {
    const template = resolveTranslation(locale, key);
    if (!params) return template;
    return template.replace(/{{(\w+)}}/g, (match, name: string) =>
      Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match,
    );
  }, [locale]);

  const formatNumber = useCallback((value: number, options?: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(intlLocale, options).format(value), [intlLocale]);

  const formatCurrency = useCallback((value: number, currency: string) => {
    const normalizedCurrency = (currency || "VND").trim().toUpperCase();
    const isVnd = normalizedCurrency === "VND";
    const finalValue = isVnd ? Math.round(value) : value;
    try {
      return new Intl.NumberFormat(intlLocale, {
        style: "currency",
        currency: normalizedCurrency,
        minimumFractionDigits: isVnd ? 0 : undefined,
        maximumFractionDigits: isVnd ? 0 : 2,
      }).format(finalValue);
    } catch {
      return `${new Intl.NumberFormat(intlLocale, {
        minimumFractionDigits: isVnd ? 0 : undefined,
        maximumFractionDigits: isVnd ? 0 : 2,
      }).format(finalValue)} ${normalizedCurrency}`;
    }
  }, [intlLocale]);

  const formatDate = useCallback((value: string | number | Date, options?: Intl.DateTimeFormatOptions) => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(intlLocale, {
      timeZone: "Asia/Ho_Chi_Minh",
      ...normalizeDateTimeFormatOptions(intlLocale, options),
    }).format(date);
  }, [intlLocale]);

  const contextValue = useMemo<I18nContextValue>(() => ({
    locale,
    intlLocale,
    setLocale,
    toggleLocale,
    t,
    formatNumber,
    formatCurrency,
    formatDate,
  }), [formatCurrency, formatDate, formatNumber, intlLocale, locale, setLocale, t, toggleLocale]);

  return React.createElement(I18nContext.Provider, { value: contextValue }, children);
};

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used within I18nProvider");
  return context;
}
