import React, { useEffect, useState } from "react";
import { CalculatorIcon, CheckIcon, CloseIcon, ExchangeIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/i18n";
import {
  POPULAR_CURRENCIES,
  convertCurrency,
  getExchangeRate,
  getCachedRates,
  fetchLatestRates,
  fetchLiveExchangeRate,
} from "@/services/currency.service";
import { ExchangeRateMap } from "@/types/currency";

export interface CalculatorButtonProps {
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  id?: string;
  size?: number;
  title?: string;
}

export const CalculatorButton: React.FC<CalculatorButtonProps> = ({
  onClick,
  disabled = false,
  className = "",
  id,
  size = 22,
  title,
}) => {
  const { t } = useI18n();
  const displayTitle = title || t("transaction.calculator") || "Máy tính";

  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={displayTitle}
      aria-label={displayTitle}
      className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-clay-sm bg-clay-surface text-clay-primary border border-clay-highlight/60 shadow-clay-raised transition-all duration-200 ease-in-out hover:shadow-clay-hover hover:scale-105 active:shadow-clay-pressed active:scale-95 disabled:opacity-50 disabled:pointer-events-none ${className}`}
    >
      <CalculatorIcon size={size} />
    </button>
  );
};

export interface CalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (amount: string) => void;
  initialAmount?: string;
  title?: string;
  defaultCurrency?: string;
}

type Operator = "+" | "-" | "*" | "/";

function getNumberSeparators(locale: string): { group: string; decimal: string } {
  const defaultGroup = locale.startsWith("vi") ? "." : ",";
  const defaultDecimal = locale.startsWith("vi") ? "," : ".";

  try {
    const formatter = new Intl.NumberFormat(locale);
    if (typeof formatter.formatToParts === "function") {
      const parts = formatter.formatToParts(1234.5);
      const group = parts.find((p) => p.type === "group")?.value;
      const decimal = parts.find((p) => p.type === "decimal")?.value;
      if (group && decimal) {
        return { group, decimal };
      }
    }
    const nonDigits = formatter.format(1234.5).match(/[^\d]/g);
    const g = nonDigits?.[0];
    const d = nonDigits?.[1];
    if (g && d) {
      return { group: g, decimal: d };
    }
  } catch {
    // Fallback if Intl is unavailable or fails
  }

  return {
    group: defaultGroup,
    decimal: defaultDecimal,
  };
}

function formatDisplayValue(raw: string, locale: string): string {
  if (!raw) return "0";
  const [intPart, decPart] = raw.split(".");
  const { group, decimal } = getNumberSeparators(locale);
  const formattedInt = (intPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return decPart !== undefined ? `${formattedInt}${decimal}${decPart}` : formattedInt;
}

function formatRateDisplay(rate: number, locale: string): string {
  if (!rate || isNaN(rate)) return "1";
  const { group, decimal } = getNumberSeparators(locale);
  if (rate >= 1) {
    const rounded = Math.round(rate * 100) / 100;
    const parts = String(rounded).split(".");
    const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, group);
    return parts[1] !== undefined ? `${intPart}${decimal}${parts[1]}` : intPart;
  }
  // Rate < 1, display up to 4 significant decimal places
  return String(Number(rate.toFixed(4))).replace(".", decimal);
}

function opSymbol(op: Operator): string {
  switch (op) {
    case "+":
      return "+";
    case "-":
      return "−";
    case "*":
      return "×";
    case "/":
      return "÷";
  }
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({
  isOpen,
  onClose,
  onApply,
  initialAmount = "",
  title,
  defaultCurrency = "VND",
}) => {
  const { t, intlLocale } = useI18n();

  const [display, setDisplay] = useState<string>("0");
  const [expression, setExpression] = useState<string>("");
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

  // Currency Converter states
  const [rates, setRates] = useState<ExchangeRateMap>(() => getCachedRates());
  const [isConverterOpen, setIsConverterOpen] = useState<boolean>(false);
  const normalizedDefault = (defaultCurrency || "VND").toUpperCase();
  const [toCurrency, setToCurrency] = useState<string>(normalizedDefault);
  const [fromCurrency, setFromCurrency] = useState<string>(
    normalizedDefault === "USD" ? "VND" : "USD"
  );
  const [customRate, setCustomRate] = useState<number | undefined>(undefined);
  const [isEditingRate, setIsEditingRate] = useState<boolean>(false);
  const [customRateInput, setCustomRateInput] = useState<string>("");
  const [isLoadingRate, setIsLoadingRate] = useState<boolean>(false);
  const [liveRateInfo, setLiveRateInfo] = useState<{
    rate: number;
    from: string;
    to: string;
    isLive: boolean;
    note?: string;
  } | null>(null);

  // Initialize or reset when modal opens
  useEffect(() => {
    if (isOpen) {
      const sanitized = initialAmount ? String(parseFloat(initialAmount) || 0) : "0";
      setDisplay(sanitized === "0" ? "0" : sanitized);
      setExpression("");
      setPrevValue(null);
      setOperator(null);
      setWaitingForOperand(false);
      setIsCalculated(false);

      // Reset converter state on open
      const def = (defaultCurrency || "VND").toUpperCase();
      setToCurrency(def);
      setFromCurrency(def === "USD" ? "VND" : "USD");
      setCustomRate(undefined);
      setIsEditingRate(false);
      setLiveRateInfo(null);
      setIsLoadingRate(false);

      // Refresh rates in background
      fetchLatestRates().then((latest) => {
        if (latest) setRates(latest);
      });
    }
  }, [isOpen, initialAmount, defaultCurrency]);

  if (!isOpen) return null;

  const baselineRate = getExchangeRate(fromCurrency, toCurrency, rates, customRate);
  const activeRate =
    customRate !== undefined
      ? customRate
      : liveRateInfo &&
        liveRateInfo.from === fromCurrency &&
        liveRateInfo.to === toCurrency
      ? liveRateInfo.rate
      : baselineRate;

  const currentNum = parseFloat(display) || 0;
  const conversionResult = convertCurrency({
    amount: currentNum,
    from: fromCurrency,
    to: toCurrency,
    customRate: activeRate,
  });

  const fetchRate = async (from: string, to: string) => {
    const fromCode = from.toUpperCase().trim();
    const toCode = to.toUpperCase().trim();

    if (fromCode === toCode) {
      setLiveRateInfo({
        rate: 1,
        from: fromCode,
        to: toCode,
        isLive: true,
        note: t("currency.sameCurrencyNote") || "Tỷ giá giữa cùng một loại tiền tệ",
      });
      return;
    }

    setIsLoadingRate(true);
    try {
      const result = await fetchLiveExchangeRate(fromCode, toCode);
      setLiveRateInfo({
        rate: result.rate,
        from: fromCode,
        to: toCode,
        isLive: result.isLive,
        note: result.note,
      });
    } catch (err) {
      console.warn("Could not fetch live exchange rate, fallback to local rate:", err);
      setLiveRateInfo({
        rate: baselineRate,
        from: fromCode,
        to: toCode,
        isLive: false,
        note: t("currency.estimated") || "Cơ sở",
      });
    } finally {
      setIsLoadingRate(false);
    }
  };

  const handleToggleConverter = () => {
    const nextState = !isConverterOpen;
    setIsConverterOpen(nextState);

    // Trigger live rate fetch when user opens the currency converter
    if (nextState) {
      fetchRate(fromCurrency, toCurrency);
    }
  };

  const handleApplyConversion = () => {
    const convertedStr = String(conversionResult.toAmount);
    setDisplay(convertedStr);
    setExpression(`${formatDisplayValue(display, intlLocale)} ${fromCurrency} ➔ ${toCurrency}`);
    setIsCalculated(true);
  };

  const handleSwapCurrencies = () => {
    const nextFrom = toCurrency;
    const nextTo = fromCurrency;
    setFromCurrency(nextFrom);
    setToCurrency(nextTo);
    setCustomRate(undefined);
    setIsEditingRate(false);
    fetchRate(nextFrom, nextTo);
  };

  const handleSaveCustomRate = () => {
    const parsed = parseFloat(customRateInput);
    if (parsed > 0) {
      setCustomRate(parsed);
    } else {
      setCustomRate(undefined);
    }
    setIsEditingRate(false);
  };

  const calculateResult = (prev: number, current: number, op: Operator): number => {
    let res = 0;
    switch (op) {
      case "+":
        res = prev + current;
        break;
      case "-":
        res = prev - current;
        break;
      case "*":
        res = prev * current;
        break;
      case "/":
        res = current === 0 ? 0 : prev / current;
        break;
    }
    // Round to 2 decimal places and ensure non-negative
    const rounded = Math.round(res * 100) / 100;
    return Math.max(0, rounded);
  };

  const handleDigit = (digit: string) => {
    if (isCalculated) {
      setIsCalculated(false);
      if (digit === "0") {
        if (display !== "0") {
          const current = parseFloat(display) || 0;
          const nextVal = display.includes(".")
            ? Math.round(current * 10 * 100) / 100
            : display + "0";
          const nextStr = String(nextVal);
          if (nextStr.length <= 14) {
            setDisplay(nextStr);
            setExpression("");
          }
        }
        return;
      }
      // Digit 1-9: starts fresh number
      setDisplay(digit);
      setExpression("");
      return;
    }

    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      if (display === "0") {
        setDisplay(digit);
      } else if (display.length < 14) {
        setDisplay(display + digit);
      }
    }
  };

  const handleTripleZero = () => {
    if (isCalculated) {
      setIsCalculated(false);
      if (display !== "0") {
        const current = parseFloat(display) || 0;
        const nextVal = display.includes(".")
          ? Math.round(current * 1000 * 100) / 100
          : display + "000";
        const nextStr = String(nextVal);
        if (nextStr.length <= 14) {
          setDisplay(nextStr);
          setExpression("");
        }
      }
      return;
    }

    if (waitingForOperand) {
      setDisplay("0");
      setWaitingForOperand(false);
    } else {
      if (display !== "0" && display.length <= 11) {
        setDisplay(display + "000");
      }
    }
  };

  const handleDecimal = () => {
    if (isCalculated) {
      setIsCalculated(false);
      setDisplay("0.");
      setExpression("");
      return;
    }

    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
    } else if (!display.includes(".")) {
      setDisplay(display + ".");
    }
  };

  const handleOperator = (nextOp: Operator) => {
    setIsCalculated(false);
    const currentNum = parseFloat(display) || 0;

    if (prevValue !== null && operator && !waitingForOperand) {
      const computed = calculateResult(prevValue, currentNum, operator);
      setPrevValue(computed);
      setDisplay(String(computed));
      setExpression(`${formatDisplayValue(String(computed), intlLocale)} ${opSymbol(nextOp)}`);
    } else {
      setPrevValue(currentNum);
      setExpression(`${formatDisplayValue(display, intlLocale)} ${opSymbol(nextOp)}`);
    }

    setOperator(nextOp);
    setWaitingForOperand(true);
  };

  const handleEquals = () => {
    if (prevValue === null || !operator) return;

    const currentNum = parseFloat(display) || 0;
    const computed = calculateResult(prevValue, currentNum, operator);

    setExpression(
      `${formatDisplayValue(String(prevValue), intlLocale)} ${opSymbol(operator)} ${formatDisplayValue(display, intlLocale)} =`
    );
    setDisplay(String(computed));
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setIsCalculated(true);
  };

  const handleClear = () => {
    setDisplay("0");
    setExpression("");
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setIsCalculated(false);
  };

  const handleBackspace = () => {
    if (isCalculated) {
      setIsCalculated(false);
      setExpression("");
    }
    if (waitingForOperand) return;
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay("0");
    }
  };

  const handleDone = () => {
    let finalNum = parseFloat(display) || 0;

    // If there's an uncompleted operation, calculate it
    if (prevValue !== null && operator && !waitingForOperand) {
      finalNum = calculateResult(prevValue, finalNum, operator);
    }

    finalNum = Math.max(0, finalNum);
    const resultStr = Number.isInteger(finalNum)
      ? String(finalNum)
      : String(Number(finalNum.toFixed(2)));

    onApply(resultStr);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1050] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-clay-overlay/60 backdrop-blur-[6px] transition-opacity"
        onClick={onClose}
      />

      {/* Calculator Container */}
      <div className="relative w-full max-w-[340px] sm:max-w-sm my-auto bg-clay-surface rounded-clay-lg shadow-clay-modal border border-clay-highlight/60 p-4 sm:p-5 flex flex-col gap-3 select-none animate-modal-content-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-1 border-b border-clay-text-muted/10">
          <div className="flex items-center gap-2">
            <CalculatorIcon size={22} className="text-clay-primary" />
            <h3 className="clay-title-h3 text-base">
              {title || t("transaction.calculatorTitle") || "Máy tính giao dịch"}
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Currency Converter Toggle Button (Next to X) */}
            <button
              id="btn-toggle-converter"
              type="button"
              onClick={handleToggleConverter}
              title={t("currency.converterTitle") || "Chuyển đổi ngoại tệ"}
              aria-label={t("currency.converterTitle") || "Chuyển đổi ngoại tệ"}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 ease-in-out ${
                isConverterOpen
                  ? "bg-clay-primary text-clay-on-primary shadow-clay-pressed scale-95"
                  : "bg-clay-bg text-clay-primary border border-clay-highlight/50 shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed hover:scale-105 active:scale-95"
              }`}
            >
              <ExchangeIcon size={18} className={isLoadingRate ? "animate-spin" : ""} />
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label={t("accessibility.closeModal") || "Đóng"}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-clay-bg text-clay-text-muted hover:text-clay-text shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>

        {/* Currency Converter Section (Expandable) */}
        {isConverterOpen && (
          <div className="bg-clay-bg rounded-clay-sm p-3 shadow-clay-pressed border border-clay-highlight/30 flex flex-col gap-2 text-xs font-nunito animate-modal-content-in">
            {/* Currencies Selector Row */}
            <div className="flex items-center justify-between gap-2">
              {/* From Currency */}
              <div className="flex-1 flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-clay-text-muted">{t("currency.from") || "Từ"}</span>
                <select
                  value={fromCurrency}
                  onChange={(e) => {
                    const newFrom = e.target.value;
                    setFromCurrency(newFrom);
                    setCustomRate(undefined);
                    setIsEditingRate(false);
                    fetchRate(newFrom, toCurrency);
                  }}
                  className="w-full bg-clay-surface text-clay-text font-baloo font-bold text-xs rounded-clay-sm border border-clay-highlight/60 shadow-clay-raised px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-clay-primary/50 cursor-pointer"
                >
                  {POPULAR_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>

              {/* Swap Button */}
              <button
                type="button"
                onClick={handleSwapCurrencies}
                title={t("currency.swap") || "Đảo chiều"}
                className="mt-4 w-7 h-7 rounded-full flex items-center justify-center bg-clay-surface text-clay-primary border border-clay-highlight/50 shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed hover:scale-105 active:scale-95 transition-all duration-150 shrink-0"
              >
                <ExchangeIcon size={14} />
              </button>

              {/* To Currency */}
              <div className="flex-1 flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold text-clay-text-muted">{t("currency.to") || "Sang"}</span>
                <select
                  value={toCurrency}
                  onChange={(e) => {
                    const newTo = e.target.value;
                    setToCurrency(newTo);
                    setCustomRate(undefined);
                    setIsEditingRate(false);
                    fetchRate(fromCurrency, newTo);
                  }}
                  className="w-full bg-clay-surface text-clay-text font-baloo font-bold text-xs rounded-clay-sm border border-clay-highlight/60 shadow-clay-raised px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-clay-primary/50 cursor-pointer"
                >
                  {POPULAR_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Exchange Rate & Edit Rate Row */}
            <div className="flex items-center justify-between pt-1 border-t border-clay-text-muted/10">
              <div className="flex items-center gap-1.5 text-[11px] text-clay-text-muted">
                <span>{t("currency.exchangeRate") || "Tỷ giá"}:</span>
                {isLoadingRate ? (
                  <span className="text-[11px] text-clay-primary flex items-center gap-1 font-semibold animate-pulse">
                    <span className="inline-block w-2.5 h-2.5 border-2 border-clay-primary/30 border-t-clay-primary rounded-full animate-spin"></span>
                    {t("currency.updatingRate") || "Đang cập nhật tỷ giá..."}
                  </span>
                ) : isEditingRate ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={customRateInput}
                      onChange={(e) => setCustomRateInput(e.target.value)}
                      placeholder={String(activeRate)}
                      className="w-20 bg-clay-surface text-clay-text font-baloo font-semibold text-xs rounded px-1.5 py-0.5 border border-clay-highlight shadow-clay-pressed focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveCustomRate}
                      className="text-[10px] text-clay-primary font-bold hover:underline"
                    >
                      {t("common.save") || "Lưu"}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <span className="font-baloo font-bold text-clay-text text-xs flex items-center gap-1">
                      1 {fromCurrency} = {formatRateDisplay(activeRate, intlLocale)} {toCurrency}
                      {customRate !== undefined ? (
                        <span className="ml-1 text-[10px] text-clay-expense font-normal">
                          ({t("currency.custom") || "Tùy biến"})
                        </span>
                      ) : liveRateInfo && liveRateInfo.from === fromCurrency && liveRateInfo.to === toCurrency && liveRateInfo.isLive ? (
                        <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                          {t("currency.liveBadge") || "Thị trường"}
                        </span>
                      ) : (
                        <span className="ml-1 text-[10px] text-clay-text-muted/70 font-normal">
                          ({t("currency.estimated") || "Cơ sở"})
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => fetchRate(fromCurrency, toCurrency)}
                      disabled={isLoadingRate}
                      title={t("currency.refreshRate") || "Cập nhật tỷ giá thị trường"}
                      aria-label={t("currency.refreshRate") || "Cập nhật tỷ giá thị trường"}
                      className="w-5 h-5 rounded-full flex items-center justify-center text-clay-text-muted hover:text-clay-primary hover:bg-clay-surface active:scale-95 disabled:opacity-40 transition-all ml-0.5"
                    >
                      <ExchangeIcon size={12} className={isLoadingRate ? "animate-spin" : ""} />
                    </button>
                  </div>
                )}
              </div>

              {!isEditingRate && !isLoadingRate && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomRateInput(String(activeRate));
                    setIsEditingRate(true);
                  }}
                  className="text-[11px] text-clay-primary hover:text-clay-primary-dark font-medium underline transition-colors"
                >
                  {t("currency.customRate") || "Sửa tỷ giá"}
                </button>
              )}
            </div>

            {/* Live Feed Note if available */}
            {liveRateInfo && liveRateInfo.from === fromCurrency && liveRateInfo.to === toCurrency && liveRateInfo.note && (
              <div className="text-[10px] text-clay-text-muted italic bg-clay-surface/50 px-2 py-0.5 rounded border border-clay-highlight/20 truncate">
                💡 {liveRateInfo.note}
              </div>
            )}

            {/* Live Conversion Preview & Apply Button */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-clay-text-muted/10 bg-clay-surface/70 rounded-clay-sm p-2 border border-clay-highlight/40">
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] text-clay-text-muted">
                  {formatDisplayValue(display, intlLocale)} {fromCurrency} ≈
                </span>
                <span className="font-baloo font-bold text-sm text-clay-income truncate">
                  {formatDisplayValue(String(conversionResult.toAmount), intlLocale)} {toCurrency}
                </span>
              </div>
              <button
                id="btn-apply-converted-currency"
                type="button"
                onClick={handleApplyConversion}
                disabled={isLoadingRate}
                className="px-2.5 py-1.5 rounded-clay-sm bg-clay-primary text-clay-on-primary font-baloo font-bold text-xs shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:scale-95 disabled:opacity-60 disabled:pointer-events-none transition-all duration-150 shrink-0"
              >
                {t("currency.apply") || "Áp dụng"}
              </button>
            </div>
          </div>
        )}

        {/* Display Screen */}
        <div className="bg-clay-bg rounded-clay-sm p-3 shadow-clay-pressed border border-clay-highlight/30 flex flex-col justify-center min-h-[68px] text-right">
          <div className="flex items-center justify-between text-xs font-nunito font-semibold text-clay-text-muted/80 tracking-wide h-4">
            <span className="text-[10px] font-baloo font-bold text-clay-primary/90 bg-clay-surface/80 px-1.5 py-0.5 rounded border border-clay-highlight/50 shrink-0">
              {isConverterOpen ? fromCurrency : (toCurrency || "VND")}
            </span>
            <span className="truncate ml-2">{expression || "\u00A0"}</span>
          </div>
          <div className="text-2xl font-baloo font-bold text-clay-text tracking-tight mt-0.5 truncate">
            {formatDisplayValue(display, intlLocale)}
          </div>
        </div>

        {/* Keypad Grid */}
        <div className="grid grid-cols-4 gap-2">
          {/* Row 1 */}
          <button
            type="button"
            onClick={handleClear}
            className="h-11 rounded-clay-sm bg-clay-expense/15 text-clay-expense border border-clay-expense/30 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            C
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-11 rounded-clay-sm bg-clay-expense/15 text-clay-expense border border-clay-expense/30 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            ⌫
          </button>
          <button
            type="button"
            onClick={handleTripleZero}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-primary border border-clay-highlight/50 font-baloo font-bold text-xs shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            000
          </button>
          <button
            type="button"
            onClick={() => handleOperator("/")}
            className="h-11 rounded-clay-sm bg-clay-primary/15 text-clay-primary border border-clay-primary/30 font-baloo font-bold text-xl shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            ÷
          </button>

          {/* Row 2 */}
          <button
            type="button"
            onClick={() => handleDigit("7")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            7
          </button>
          <button
            type="button"
            onClick={() => handleDigit("8")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            8
          </button>
          <button
            type="button"
            onClick={() => handleDigit("9")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            9
          </button>
          <button
            type="button"
            onClick={() => handleOperator("*")}
            className="h-11 rounded-clay-sm bg-clay-primary/15 text-clay-primary border border-clay-primary/30 font-baloo font-bold text-xl shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            ×
          </button>

          {/* Row 3 */}
          <button
            type="button"
            onClick={() => handleDigit("4")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            4
          </button>
          <button
            type="button"
            onClick={() => handleDigit("5")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            5
          </button>
          <button
            type="button"
            onClick={() => handleDigit("6")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            6
          </button>
          <button
            type="button"
            onClick={() => handleOperator("-")}
            className="h-11 rounded-clay-sm bg-clay-primary/15 text-clay-primary border border-clay-primary/30 font-baloo font-bold text-xl shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            −
          </button>

          {/* Row 4 */}
          <button
            type="button"
            onClick={() => handleDigit("1")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            1
          </button>
          <button
            type="button"
            onClick={() => handleDigit("2")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            2
          </button>
          <button
            type="button"
            onClick={() => handleDigit("3")}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            3
          </button>
          <button
            type="button"
            onClick={() => handleOperator("+")}
            className="h-11 rounded-clay-sm bg-clay-primary/15 text-clay-primary border border-clay-primary/30 font-baloo font-bold text-xl shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            +
          </button>

          {/* Row 5 */}
          <button
            type="button"
            onClick={() => handleDigit("0")}
            className="col-span-2 h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-base shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDecimal}
            className="h-11 rounded-clay-sm bg-clay-surface text-clay-text border border-clay-highlight/50 font-baloo font-bold text-lg shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            .
          </button>
          <button
            type="button"
            onClick={handleEquals}
            className="h-11 rounded-clay-sm bg-clay-primary text-clay-on-primary border border-clay-primary-dark/30 font-baloo font-bold text-xl shadow-clay-raised hover:shadow-clay-hover active:shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            =
          </button>
        </div>

        {/* Done Action Button */}
        <Button
          id="btn-calc-done"
          type="button"
          variant="primary"
          fullWidth
          onClick={handleDone}
          className="mt-1 py-3 text-base font-baloo font-bold shadow-clay-raised"
        >
          <span className="flex items-center justify-center gap-2">
            <CheckIcon size={18} />
            <span>{t("transaction.calcDone") || "Xong"}</span>
          </span>
        </Button>
      </div>
    </div>
  );
};

export default CalculatorModal;
