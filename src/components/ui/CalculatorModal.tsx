import React, { useEffect, useState } from "react";
import { CalculatorIcon, CheckIcon, CloseIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/i18n";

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
}) => {
  const { t, intlLocale } = useI18n();

  const [display, setDisplay] = useState<string>("0");
  const [expression, setExpression] = useState<string>("");
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);
  const [isCalculated, setIsCalculated] = useState<boolean>(false);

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
    }
  }, [isOpen, initialAmount]);

  if (!isOpen) return null;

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
    <div className="fixed inset-0 z-[1050] flex items-end justify-center p-0 sm:items-center sm:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-clay-overlay/60 backdrop-blur-[6px] transition-opacity"
        onClick={onClose}
      />

      {/* Calculator Container */}
      <div className="relative w-full max-w-xs bg-clay-surface rounded-t-clay-lg sm:rounded-clay-lg shadow-clay-modal border-t border-x sm:border border-clay-highlight/60 p-5 flex flex-col gap-3.5 select-none animate-modal-content-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-1 border-b border-clay-text-muted/10">
          <div className="flex items-center gap-2">
            <CalculatorIcon size={22} className="text-clay-primary" />
            <h3 className="clay-title-h3 text-base">
              {title || t("transaction.calculatorTitle") || "Máy tính giao dịch"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("accessibility.closeModal") || "Đóng"}
            className="w-7 h-7 rounded-full flex items-center justify-center bg-clay-bg text-clay-text-muted hover:text-clay-text shadow-clay-pressed active:translate-y-[1px] transition-all duration-150"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {/* Display Screen */}
        <div className="bg-clay-bg rounded-clay-sm p-3 shadow-clay-pressed border border-clay-highlight/30 flex flex-col justify-center min-h-[68px] text-right">
          <div className="text-xs font-nunito font-semibold text-clay-text-muted/80 tracking-wide h-4 truncate">
            {expression || "\u00A0"}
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
