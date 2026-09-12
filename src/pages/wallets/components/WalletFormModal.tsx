import React, { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { WALLET_COLORS, WALLET_ICONS } from "@/lib/wallet-format";
import { Wallet, WalletInput } from "@/types/wallet";
import { WalletArtwork } from "@/components/shared/WalletArtwork";
import { TranslationFunction, useI18n } from "@/i18n";

const balancePattern = /^-?(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

function getNumberSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  return {
    group: parts.find((part) => part.type === "group")?.value || ",",
    decimal: parts.find((part) => part.type === "decimal")?.value || ".",
  };
}

function formatBalanceInput(value: string, locale: string, currency?: string): string {
  if (!value || value === "-") {
    return value;
  }

  const isNegative = value.startsWith("-");
  const unsignedValue = value.replace(/^-/, "");
  const [integerPart, decimalPart] = unsignedValue.split(".");
  const { group, decimal } = getNumberSeparators(locale);
  const groupedInteger = (integerPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, group);

  if (currency === "VND") {
    return `${isNegative ? "-" : ""}${groupedInteger}`;
  }

  return `${isNegative ? "-" : ""}${groupedInteger}${decimalPart !== undefined ? `${decimal}${decimalPart}` : ""}`;
}

function parseBalanceInput(value: string, locale: string, currency?: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue || trimmedValue === "-") {
    return trimmedValue;
  }

  const { group, decimal } = getNumberSeparators(locale);
  const isNegative = trimmedValue.startsWith("-");
  const unsignedValue = trimmedValue.replace(/^-/, "");

  if (currency === "VND") {
    const integerDigits = unsignedValue.replace(/\D/g, "").slice(0, 16);
    const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, "") || (integerDigits.length > 0 ? "0" : "");
    return `${isNegative ? "-" : ""}${normalizedInteger}`;
  }

  let integerDisplay = unsignedValue;
  let decimalDisplay: string | undefined;

  if (unsignedValue.includes(decimal)) {
    const localeNormalized = unsignedValue.split(group).join("");
    [integerDisplay, decimalDisplay] = localeNormalized.split(decimal, 2);
  } else if (/^\d+[.,]\d{0,2}$/.test(unsignedValue)) {
    const separatorIndex = Math.max(unsignedValue.lastIndexOf("."), unsignedValue.lastIndexOf(","));
    integerDisplay = unsignedValue.slice(0, separatorIndex);
    decimalDisplay = unsignedValue.slice(separatorIndex + 1);
  } else {
    integerDisplay = unsignedValue.split(group).join("");
  }

  const integerDigits = integerDisplay.replace(/\D/g, "").slice(0, 16);
  const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, "") || "0";
  const decimalDigits = decimalDisplay?.replace(/\D/g, "").slice(0, 2);

  return `${isNegative ? "-" : ""}${normalizedInteger}${decimalDisplay !== undefined ? `.${decimalDigits}` : ""}`;
}

function normalizeInitialBalance(balance?: string, currency?: string): string {
  if (!balance) return "0";
  const trimmed = balance.trim();
  if (currency === "VND" || trimmed.endsWith(".00")) {
    const num = Number(trimmed);
    if (Number.isFinite(num) && (currency === "VND" || num % 1 === 0)) {
      return String(Math.trunc(num));
    }
  }
  return trimmed;
}

const createWalletFormSchema = (t: TranslationFunction) => z.object({
  name: z.string().trim().min(1, t("validation.walletNameRequired")).max(100, t("validation.walletNameMax")),
  balance: z.string().trim().regex(balancePattern, t("validation.balanceInvalid")),
  currency: z.string().trim().length(3, t("validation.currencyLength")).regex(/^[A-Za-z]{3}$/, t("validation.currencyLetters")),
  icon: z.string().min(1),
  color: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  description: z.string().trim().max(500, t("validation.descriptionMax")),
  isDefault: z.boolean(),
});

type WalletFormValues = z.infer<ReturnType<typeof createWalletFormSchema>>;

interface WalletFormModalProps {
  isOpen: boolean;
  wallet?: Wallet;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: WalletInput) => void;
}

function getDefaultValues(wallet?: Wallet): WalletFormValues {
  const currency = wallet?.currency || "VND";
  return {
    name: wallet?.name || "",
    balance: normalizeInitialBalance(wallet?.balance, currency),
    currency,
    icon: wallet?.icon || "wallet",
    color: wallet?.color || WALLET_COLORS[0],
    description: wallet?.description || "",
    isDefault: wallet?.isDefault || false,
  };
}

export const WalletFormModal: React.FC<WalletFormModalProps> = ({
  isOpen,
  wallet,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const { intlLocale, t } = useI18n();
  const walletFormSchema = useMemo(() => createWalletFormSchema(t), [t]);
  const formId = wallet ? `edit-wallet-${wallet.id}` : "create-wallet";
  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: getDefaultValues(wallet),
  });

  useEffect(() => {
    if (isOpen) {
      reset(getDefaultValues(wallet));
    }
  }, [isOpen, reset, wallet]);

  const selectedIcon = watch("icon");
  const selectedColor = watch("color");
  const currentCurrency = watch("currency")?.trim()?.toUpperCase() || "VND";
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  const submitForm = (values: WalletFormValues) => {
    const currency = values.currency.trim().toUpperCase();
    const balance = values.balance.trim();
    const normalizedBalance = currency === "VND" ? normalizeInitialBalance(balance, "VND") : balance;

    onSubmit({
      name: values.name.trim(),
      balance: normalizedBalance,
      currency,
      icon: values.icon,
      color: values.color,
      description: values.description.trim() || null,
      ...(!wallet ? { isDefault: values.isDefault } : {}),
    });
  };

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={wallet ? t("wallet.form.editTitle") : t("wallet.form.createTitle")}
      footer={(
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting} className="text-sm px-4">
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} disabled={isSubmitting} className="text-sm px-4">
            {isSubmitting ? t("common.saving") : wallet ? t("wallet.form.saveChanges") : t("wallet.create")}
          </Button>
        </>
      )}
    >
      <form id={formId} onSubmit={handleSubmit(submitForm)} className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-clay bg-clay-bg p-3 shadow-clay-pressed">
          <WalletArtwork icon={selectedIcon} color={selectedColor} />
          <div>
            <p className="font-baloo font-bold text-clay-text">{t("wallet.form.preview")}</p>
            <p className="clay-caption">{t("wallet.form.previewHint")}</p>
          </div>
        </div>

        <Input label={t("wallet.form.name")} placeholder={t("wallet.form.namePlaceholder")} error={errors.name?.message} disabled={isSubmitting} {...register("name")} />

        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <Controller
              name="balance"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  label={t("wallet.form.balance")}
                  inputMode={currentCurrency === "VND" ? "numeric" : "decimal"}
                  placeholder="0"
                  error={errors.balance?.message}
                  disabled={isSubmitting}
                  className="tabular-nums font-semibold"
                  value={formatBalanceInput(field.value, intlLocale, currentCurrency)}
                  onChange={(event) => field.onChange(parseBalanceInput(event.target.value, intlLocale, currentCurrency))}
                />
              )}
            />
          </div>
          <div className="w-[96px] shrink-0">
            <Input label={t("wallet.form.currency")} maxLength={3} placeholder="VND" error={errors.currency?.message} disabled={isSubmitting} className="uppercase" {...register("currency")} />
          </div>
          <div className="flex flex-col items-center justify-end pb-0.5">
            <CalculatorButton
              id="btn-wallet-calculator"
              onClick={() => setIsCalculatorOpen(true)}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("wallet.form.icon")}</legend>
          <div className="grid grid-cols-5 gap-2">
            {WALLET_ICONS.map((item) => (
              <button
                key={item.value}
                type="button"
                title={t(item.labelKey)}
                aria-label={t(item.labelKey)}
                aria-pressed={selectedIcon === item.value}
                className={`flex justify-center rounded-clay-sm p-2 transition-all duration-200 ease-in-out ${selectedIcon === item.value ? "bg-clay-primary/20 shadow-clay-pressed" : "bg-clay-bg shadow-clay-raised"}`}
                onClick={() => setValue("icon", item.value, { shouldValidate: true })}
              >
                <WalletArtwork icon={item.value} color={selectedColor} size="sm" />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("wallet.form.color")}</legend>
          <div className="flex gap-3 px-1">
            {WALLET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={t("wallet.form.chooseColor", { color })}
                aria-pressed={selectedColor === color}
                className={`h-9 w-9 rounded-full border-2 transition-all duration-200 ease-in-out ${selectedColor === color ? "scale-110 border-clay-text shadow-clay-raised" : "border-clay-highlight/70"}`}
                style={{ backgroundColor: color }}
                onClick={() => setValue("color", color, { shouldValidate: true })}
              />
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${formId}-description`} className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("wallet.form.description")}</label>
          <textarea
            id={`${formId}-description`}
            rows={3}
            placeholder={t("wallet.form.descriptionPlaceholder")}
            disabled={isSubmitting}
            className={`w-full resize-none rounded-clay-sm border bg-clay-bg px-4 py-3 font-nunito text-base text-clay-text shadow-clay-pressed transition-all duration-200 ease-in-out placeholder:text-clay-text-muted/65 focus:border-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/20 ${errors.description ? "border-clay-expense" : "border-transparent"}`}
            {...register("description")}
          />
          {errors.description && <span className="px-1 font-nunito text-xs text-clay-expense">{errors.description.message}</span>}
        </div>

        {!wallet && (
          <label className="flex cursor-pointer items-start gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-clay-primary" disabled={isSubmitting} {...register("isDefault")} />
            <span>
              <span className="block font-nunito text-sm font-bold text-clay-text">{t("wallet.form.defaultTitle")}</span>
              <span className="clay-caption block">{t("wallet.form.defaultHint")}</span>
            </span>
          </label>
        )}
      </form>
    </Modal>

    <CalculatorModal
      isOpen={isCalculatorOpen}
      onClose={() => setIsCalculatorOpen(false)}
      initialAmount={watch("balance")}
      defaultCurrency={currentCurrency}
      onApply={(calculatedAmount) => {
        setValue("balance", calculatedAmount, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }}
    />
  </>
  );
};
