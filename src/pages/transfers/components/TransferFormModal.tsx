import React, { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { useWalletSearch } from "@/hooks/use-wallets";
import { TranslationFunction, useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";
import { formatWalletBalance } from "@/lib/wallet-format";
import { CreateTransferInput } from "@/types/transfer";
import { Wallet } from "@/types/wallet";
import { businessWallTimeToIso, instantToBusinessDateTimeInput } from "@/lib/business-time";
import { formatAmountInput, parseAmountInput, normalizeAmountInput } from "@/lib/money-input";

const amountPattern = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

function hasSufficientBalance(amount: string, balance: string): boolean {
  if (balance.trim().startsWith("-")) return false;

  const normalize = (value: string) => {
    const [rawInteger = "0", rawDecimal = ""] = value.trim().split(".");
    const integer = rawInteger.replace(/^0+(?=\d)/, "") || "0";
    return { integer, decimal: rawDecimal.padEnd(2, "0").slice(0, 2) };
  };
  const left = normalize(amount);
  const right = normalize(balance);

  if (left.integer.length !== right.integer.length) {
    return left.integer.length < right.integer.length;
  }
  if (left.integer !== right.integer) {
    return left.integer < right.integer;
  }
  return left.decimal <= right.decimal;
}

function toLocalDateTimeInput(value?: string): string {
  return instantToBusinessDateTimeInput(value);
}

function createTransferSchema(t: TranslationFunction, wallets: Wallet[]) {
  return z.object({
    sourceWalletId: z.string().min(1, t("validation.transferSourceRequired")),
    destinationWalletId: z.string().min(1, t("validation.transferDestinationRequired")),
    amount: z.string()
      .trim()
      .min(1, t("validation.transferAmountRequired"))
      .regex(amountPattern, t("validation.transferAmountInvalid"))
      .refine((value) => Number(value) > 0, t("validation.transferAmountInvalid")),
    note: z.string().max(500, t("validation.transferNoteMax")).optional().or(z.literal("")),
    transferredAt: z.string().min(1, t("validation.transferDateRequired")),
  }).superRefine((values, context) => {
    if (values.sourceWalletId && values.sourceWalletId === values.destinationWalletId) {
      context.addIssue({
        code: "custom",
        message: t("validation.transferWalletsDifferent"),
        path: ["destinationWalletId"],
      });
    }

    const sourceWallet = wallets.find((wallet) => wallet.id === values.sourceWalletId);
    const destinationWallet = wallets.find((wallet) => wallet.id === values.destinationWalletId);
    if (sourceWallet && destinationWallet && sourceWallet.currency !== destinationWallet.currency) {
      context.addIssue({
        code: "custom",
        message: t("validation.transferCurrencyMismatch"),
        path: ["destinationWalletId"],
      });
    }
    if (sourceWallet && amountPattern.test(values.amount) && Number(values.amount) > 0
      && !hasSufficientBalance(values.amount, sourceWallet.balance)) {
      context.addIssue({
        code: "custom",
        message: t("validation.transferInsufficientBalance"),
        path: ["amount"],
      });
    }
  });
}

type TransferFormValues = z.infer<ReturnType<typeof createTransferSchema>>;

interface TransferFormModalProps {
  isOpen: boolean;
  draft?: CreateTransferInput | null;
  onClose: () => void;
  onSubmit: (input: CreateTransferInput) => void;
}

export const TransferFormModal: React.FC<TransferFormModalProps> = ({
  isOpen,
  draft,
  onClose,
  onSubmit,
}) => {
  const { t, intlLocale } = useI18n();
  const walletsQuery = useWalletSearch({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
  }, isOpen);
  const wallets = useMemo(
    () => (walletsQuery.data?.data || []).filter((wallet) => !wallet.isArchived),
    [walletsQuery.data?.data],
  );
  const schema = useMemo(() => createTransferSchema(t, wallets), [t, wallets]);
  const defaultValues = useMemo<TransferFormValues>(() => ({
    sourceWalletId: draft?.sourceWalletId || "",
    destinationWalletId: draft?.destinationWalletId || "",
    amount: draft?.amount || "",
    note: draft?.note || "",
    transferredAt: toLocalDateTimeInput(draft?.transferredAt),
  }), [draft]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    trigger,
    watch,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const sourceWalletId = watch("sourceWalletId");
  const destinationWalletId = watch("destinationWalletId");
  const amount = watch("amount");
  const transferredAt = watch("transferredAt");
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const sourceWallet = wallets.find((wallet) => wallet.id === sourceWalletId);
  const destinationWallet = wallets.find((wallet) => wallet.id === destinationWalletId);

  useEffect(() => {
    if (sourceWallet?.currency?.toUpperCase() === "VND") {
      const current = watch("amount");
      if (current && current.includes(".")) {
        const normalized = normalizeAmountInput(current, "VND");
        if (normalized !== current) {
          setValue("amount", normalized, { shouldValidate: true, shouldDirty: true });
        }
      }
    }
  }, [sourceWallet?.currency, setValue, watch]);

  useEffect(() => {
    if (isOpen) reset(defaultValues);
  }, [defaultValues, isOpen, reset]);

  useEffect(() => {
    if (!isOpen || draft || wallets.length < 2 || sourceWalletId) return;
    const defaultWallet = wallets.find((wallet) => wallet.isDefault) || wallets[0];
    const nextWallet = wallets.find((wallet) => wallet.id !== defaultWallet.id);
    setValue("sourceWalletId", defaultWallet.id, { shouldValidate: true });
    setValue("destinationWalletId", nextWallet?.id || "", { shouldValidate: true });
  }, [draft, isOpen, setValue, sourceWalletId, wallets]);

  useEffect(() => {
    if (amount) void trigger("amount");
  }, [amount, sourceWallet?.balance, trigger]);

  const sourceOptions = [
    { value: "", label: t("transfer.selectSource") },
    ...wallets.filter((wallet) => wallet.id !== destinationWalletId).map((wallet) => ({
      value: wallet.id,
      label: `${wallet.name} · ${formatWalletBalance(wallet.balance, wallet.currency, intlLocale)}`,
    })),
  ];
  const destinationOptions = [
    { value: "", label: t("transfer.selectDestination") },
    ...wallets.filter((wallet) => wallet.id !== sourceWalletId).map((wallet) => ({
      value: wallet.id,
      label: `${wallet.name} · ${wallet.currency}`,
    })),
  ];

  const swapWallets = () => {
    setValue("sourceWalletId", destinationWalletId, { shouldValidate: true });
    setValue("destinationWalletId", sourceWalletId, { shouldValidate: true });
  };

  const submitForm = (values: TransferFormValues) => {
    onSubmit({
      sourceWalletId: values.sourceWalletId,
      destinationWalletId: values.destinationWalletId,
      amount: values.amount,
      note: values.note?.trim() || null,
      transferredAt: businessWallTimeToIso(values.transferredAt),
    });
  };

  const insufficientWallets = !walletsQuery.isLoading && !walletsQuery.isError && wallets.length < 2;

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("transfer.create")}
      footer={
        <>
          <Button type="button" variant="ghost" className="px-4 text-sm" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="create-transfer"
            className="px-4 text-sm"
            disabled={walletsQuery.isLoading || walletsQuery.isError || insufficientWallets}
          >
            {t("transfer.review")}
          </Button>
        </>
      }
    >
      <form id="create-transfer" className="flex flex-col gap-4" onSubmit={handleSubmit(submitForm)}>
        {walletsQuery.isError && (
          <div className="rounded-clay bg-clay-expense/10 p-3 text-sm font-semibold text-clay-expense">
            {getErrorMessage(walletsQuery.error, t("transfer.walletLoadFailed"))}
          </div>
        )}

        {insufficientWallets && (
          <div className="rounded-clay bg-clay-warning/15 p-3 text-sm font-semibold text-clay-text">
            {t("transfer.needTwoWallets")}
          </div>
        )}

        <Controller
          name="sourceWalletId"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label={t("transfer.sourceWallet")}
              options={sourceOptions}
              error={errors.sourceWalletId?.message}
              disabled={walletsQuery.isLoading || insufficientWallets}
            />
          )}
        />

        <div className="flex justify-center -my-1">
          <button
            type="button"
            aria-label={t("transfer.swapWallets")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-clay-primary text-clay-on-primary shadow-clay-raised transition-all duration-200 ease-in-out hover:shadow-clay-hover active:shadow-clay-pressed disabled:opacity-50"
            onClick={swapWallets}
            disabled={!sourceWalletId || !destinationWalletId}
          >
            ⇅
          </button>
        </div>

        <Controller
          name="destinationWalletId"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label={t("transfer.destinationWallet")}
              options={destinationOptions}
              error={errors.destinationWalletId?.message}
              disabled={walletsQuery.isLoading || insufficientWallets}
            />
          )}
        />

        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  label={t("transfer.amount")}
                  inputMode={sourceWallet?.currency?.toUpperCase() === "VND" ? "numeric" : "decimal"}
                  placeholder={t("transfer.amountPlaceholder")}
                  error={errors.amount?.message}
                  disabled={walletsQuery.isLoading || insufficientWallets}
                  className="font-semibold tabular-nums"
                  value={formatAmountInput(field.value, intlLocale, sourceWallet?.currency)}
                  onChange={(event) => field.onChange(parseAmountInput(event.target.value, intlLocale, sourceWallet?.currency))}
                  endAdornment={sourceWallet ? (
                    <span className="text-xs font-bold text-clay-text-muted">{sourceWallet.currency}</span>
                  ) : undefined}
                />
              )}
            />
          </div>
          <div className="flex flex-col items-center justify-end pb-0.5">
            <CalculatorButton
              id="btn-transfer-calculator"
              onClick={() => setIsCalculatorOpen(true)}
              disabled={walletsQuery.isLoading || insufficientWallets}
            />
          </div>
        </div>

        {sourceWallet && (
          <div className="-mt-2 flex flex-wrap justify-between gap-1 px-1 text-xs font-semibold text-clay-text-muted">
            <span>{t("transfer.availableBalance")}</span>
            <span className="tabular-nums text-clay-primary">
              {formatWalletBalance(sourceWallet.balance, sourceWallet.currency, intlLocale)}
            </span>
          </div>
        )}

        {sourceWallet && destinationWallet && sourceWallet.currency !== destinationWallet.currency && (
          <div className="rounded-clay bg-clay-info/15 p-3 text-xs font-semibold text-clay-text">
            {t("transfer.currencyNotice", {
              source: sourceWallet.currency,
              destination: destinationWallet.currency,
            })}
          </div>
        )}

        <LocalizedDateInput
          label={t("transfer.transferredAt")}
          type="datetime-local"
          value={transferredAt}
          error={errors.transferredAt?.message}
          disabled={walletsQuery.isLoading || insufficientWallets}
          {...register("transferredAt")}
        />

        <Input
          label={t("transfer.note")}
          placeholder={t("transfer.notePlaceholder")}
          error={errors.note?.message}
          disabled={walletsQuery.isLoading || insufficientWallets}
          {...register("note")}
        />
      </form>
    </Modal>

    <CalculatorModal
      isOpen={isCalculatorOpen}
      onClose={() => setIsCalculatorOpen(false)}
      initialAmount={watch("amount")}
      onApply={(calculatedAmount) => {
        setValue("amount", calculatedAmount, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }}
    />
  </>
  );
};
