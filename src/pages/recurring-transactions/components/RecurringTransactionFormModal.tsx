import React, { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { useI18n, TranslationFunction } from "@/i18n";
import { useWallets } from "@/hooks/use-wallets";
import { useCategoryTree } from "@/hooks/use-categories";
import { getCategoryDisplayName } from "@/lib/category-format";
import { todayInBusinessTime } from "@/lib/business-time";
import { CategoryTreeNode, TransactionType } from "@/types/category";
import {
  RecurringTransactionInput,
  RecurringTransactionSchedule,
} from "@/types/recurring-transaction";

import { formatAmountInput, parseAmountInput, normalizeAmountInput } from "@/lib/money-input";

const amountPattern = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

function schema(t: TranslationFunction) {
  return z.object({
    type: z.enum(["INCOME", "EXPENSE"]),
    amount: z.string().regex(amountPattern, t("recurringTransactions.validation.amount"))
      .refine((value) => Number(value) > 0, t("recurringTransactions.validation.amount")),
    walletId: z.string().min(1, t("recurringTransactions.validation.wallet")),
    categoryId: z.string().min(1, t("recurringTransactions.validation.category")),
    description: z.string().max(500),
    location: z.string().max(255),
    frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
    repeatInterval: z.number().int().min(1).max(365),
    anchorDate: z.string().min(1, t("recurringTransactions.validation.anchorDate")),
    endDate: z.string(),
    missedRunPolicy: z.enum(["SKIP", "CATCH_UP"]),
    enableReminder: z.boolean(),
    remindDaysBefore: z.number().int().min(0).max(30).nullable().optional(),
  }).superRefine((values, context) => {
    if (values.endDate && values.endDate < values.anchorDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: t("recurringTransactions.validation.endDate"),
      });
    }
  });
}

type FormValues = z.infer<ReturnType<typeof schema>>;

interface Props {
  isOpen: boolean;
  schedule?: RecurringTransactionSchedule;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: RecurringTransactionInput) => void;
}

interface FlatCategory { node: CategoryTreeNode; depth: number }

function flatten(nodes: CategoryTreeNode[], depth = 0): FlatCategory[] {
  return nodes.flatMap((node) => [
    { node, depth },
    ...flatten(node.children, depth + 1),
  ]);
}

function defaults(schedule?: RecurringTransactionSchedule, defaultCurrency = "VND"): FormValues {
  const hasReminder = schedule
    ? (schedule.remindDaysBefore !== undefined && schedule.remindDaysBefore !== null)
    : true;
  const currency = schedule?.wallet?.currency || defaultCurrency;
  return {
    type: schedule?.type || "EXPENSE",
    amount: normalizeAmountInput(schedule?.amount, currency),
    walletId: schedule?.walletId || "",
    categoryId: schedule?.categoryId || "",
    description: schedule?.description || "",
    location: schedule?.location || "",
    frequency: schedule?.frequency || "MONTHLY",
    repeatInterval: schedule?.repeatInterval || 1,
    anchorDate: schedule?.anchorDate || todayInBusinessTime(),
    endDate: schedule?.endDate || "",
    missedRunPolicy: schedule?.missedRunPolicy || "SKIP",
    enableReminder: hasReminder,
    remindDaysBefore: schedule?.remindDaysBefore ?? 2,
  };
}

export const RecurringTransactionFormModal: React.FC<Props> = ({
  isOpen,
  schedule,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const { t, intlLocale } = useI18n();
  const walletsQuery = useWallets({ includeArchived: false, sortBy: "name", order: "asc", page: 1, limit: 100 });
  const defaultWallet = (walletsQuery.data?.data || []).find((wallet) => wallet.isDefault) || walletsQuery.data?.data?.[0];
  const formSchema = useMemo(() => schema(t), [t]);
  const defaultValues = useMemo(() => defaults(schedule, defaultWallet?.currency), [schedule, defaultWallet?.currency]);
  const categoriesQuery = useCategoryTree({ source: "ALL", includeArchived: false });
  const { control, register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });
  const type = watch("type") as TransactionType;
  const categoryId = watch("categoryId");
  const anchorDate = watch("anchorDate");
  const endDate = watch("endDate");
  const frequency = watch("frequency");
  const enableReminder = watch("enableReminder");
  const selectedWalletId = watch("walletId");
  const selectedWallet = (walletsQuery.data?.data || []).find((w) => w.id === selectedWalletId);
  const selectedCurrency = selectedWallet?.currency || schedule?.wallet?.currency || defaultWallet?.currency || "VND";
  const isVnd = selectedCurrency.trim().toUpperCase() === "VND";
  const formId = schedule ? `edit-recurring-${schedule.id}` : "create-recurring";
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  useEffect(() => { if (isOpen) reset(defaultValues); }, [defaultValues, isOpen, reset]);

  useEffect(() => {
    if (isVnd) {
      const current = watch("amount");
      if (current && current.includes(".")) {
        const normalized = normalizeAmountInput(current, "VND");
        if (normalized !== current) {
          setValue("amount", normalized, { shouldValidate: true, shouldDirty: true });
        }
      }
    }
  }, [isVnd, setValue, watch]);

  useEffect(() => {
    if (frequency === "DAILY") {
      const currentDays = watch("remindDaysBefore");
      if (currentDays !== null && currentDays !== undefined && currentDays > 0) {
        setValue("remindDaysBefore", 0, { shouldValidate: true });
      }
    }
  }, [frequency, setValue, watch]);

  useEffect(() => {
    if (schedule || watch("walletId")) return;
    const wallets = walletsQuery.data?.data || [];
    const preferred = wallets.find((wallet) => wallet.isDefault) || wallets[0];
    if (preferred) setValue("walletId", preferred.id, { shouldValidate: true });
  }, [schedule, setValue, walletsQuery.data?.data, watch]);

  const walletOptions = useMemo(() => [
    { value: "", label: t("recurringTransactions.form.selectWallet") },
    ...(walletsQuery.data?.data || []).filter((wallet) => !wallet.isArchived).map((wallet) => ({
      value: wallet.id,
      label: `${wallet.name} (${wallet.currency})`,
    })),
  ], [t, walletsQuery.data?.data]);

  const categoryOptions = useMemo(() => [
    { value: "", label: t("recurringTransactions.form.selectCategory") },
    ...flatten(categoriesQuery.data?.data || [])
      .filter(({ node }) => node.type === type && !node.isArchived)
      .map(({ node, depth }) => ({
        value: node.id,
        label: `${"— ".repeat(Math.min(depth, 3))}${getCategoryDisplayName(node, t)}`,
      })),
  ], [categoriesQuery.data?.data, t, type]);

  const reminderOptions = useMemo(() => {
    const all = [
      { value: "0", label: t("recurringTransactions.form.remindDaysBeforeOptions.0") },
      { value: "1", label: t("recurringTransactions.form.remindDaysBeforeOptions.1") },
      { value: "2", label: t("recurringTransactions.form.remindDaysBeforeOptions.2") },
      { value: "3", label: t("recurringTransactions.form.remindDaysBeforeOptions.3") },
      { value: "5", label: t("recurringTransactions.form.remindDaysBeforeOptions.5") },
      { value: "7", label: t("recurringTransactions.form.remindDaysBeforeOptions.7") },
      { value: "14", label: t("recurringTransactions.form.remindDaysBeforeOptions.14") },
    ];
    if (frequency === "DAILY") return all.slice(0, 1);
    if (frequency === "WEEKLY") return all.slice(0, 4);
    if (frequency === "MONTHLY") return all.slice(0, 6);
    return all;
  }, [frequency, t]);

  useEffect(() => {
    if (categoryId && !categoryOptions.some((option) => option.value === categoryId)) {
      setValue("categoryId", "");
    }
  }, [categoryId, categoryOptions, setValue]);

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={schedule ? t("recurringTransactions.editTitle") : t("recurringTransactions.createTitle")}
      footer={<>
        <Button type="button" variant="ghost" className="px-4 text-sm" disabled={isSubmitting} onClick={onClose}>{t("common.cancel")}</Button>
        <Button type="submit" form={formId} className="px-4 text-sm" disabled={isSubmitting}>{isSubmitting ? t("common.saving") : t("common.save")}</Button>
      </>}
    >
      <form id={formId} className="flex flex-col gap-4" noValidate onSubmit={handleSubmit((values) => onSubmit({
        walletId: values.walletId,
        categoryId: values.categoryId,
        amount: values.amount,
        type: values.type,
        description: values.description.trim() || null,
        location: values.location.trim() || null,
        frequency: values.frequency,
        repeatInterval: values.repeatInterval,
        anchorDate: values.anchorDate,
        endDate: values.endDate || null,
        missedRunPolicy: values.missedRunPolicy,
        remindDaysBefore: values.enableReminder ? (values.remindDaysBefore ?? 0) : null,
        ...(schedule ? {} : { isActive: true }),
      }))}>
        <div className="flex items-end gap-2">
          <div className="flex-[1] min-w-0">
            <Select
              label={t("recurringTransactions.form.type")}
              options={[
                { value: "EXPENSE", label: t("transaction.typeExpense") },
                { value: "INCOME", label: t("transaction.typeIncome") },
              ]}
              disabled={isSubmitting}
              {...register("type")}
            />
          </div>
          <div className="flex flex-col items-center justify-end pb-0.5">
            <span className="font-nunito font-semibold text-sm px-1 invisible select-none" aria-hidden="true">
              &nbsp;
            </span>
            <CalculatorButton
              id="btn-recurring-calculator"
              onClick={() => setIsCalculatorOpen(true)}
              disabled={isSubmitting}
            />
          </div>
          <div className="flex-[1.2] min-w-0">
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  label={t("recurringTransactions.form.amount")}
                  inputMode={isVnd ? "numeric" : "decimal"}
                  placeholder={t("transaction.amountPlaceholder")}
                  error={errors.amount?.message}
                  disabled={isSubmitting}
                  className="tabular-nums font-semibold"
                  value={formatAmountInput(field.value, intlLocale, selectedCurrency)}
                  onChange={(event) => field.onChange(parseAmountInput(event.target.value, intlLocale, selectedCurrency))}
                />
              )}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select label={t("recurringTransactions.form.wallet")} options={walletOptions} error={errors.walletId?.message} disabled={isSubmitting || walletsQuery.isLoading} {...register("walletId")} />
          <Select label={t("recurringTransactions.form.category")} options={categoryOptions} error={errors.categoryId?.message} disabled={isSubmitting || categoriesQuery.isLoading} {...register("categoryId")} />
        </div>
        <Input label={t("recurringTransactions.form.description")} maxLength={500} disabled={isSubmitting} {...register("description")} />
        <Input label={t("recurringTransactions.form.location")} maxLength={255} disabled={isSubmitting} {...register("location")} />
        <div className="grid grid-cols-2 gap-3">
          <Select label={t("recurringTransactions.form.frequency")} options={["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].map((value) => ({ value, label: t(`recurringTransactions.frequency.${value}`) }))} disabled={isSubmitting} {...register("frequency")} />
          <Input type="number" min={1} max={365} label={t("recurringTransactions.form.repeatInterval")} error={errors.repeatInterval?.message} disabled={isSubmitting} {...register("repeatInterval", { valueAsNumber: true })} />
        </div>
        <div className="flex flex-col gap-3">
          <LocalizedDateInput type="date" showDayStepper value={anchorDate} label={t("recurringTransactions.form.anchorDate")} error={errors.anchorDate?.message} disabled={isSubmitting} {...register("anchorDate")} />
          <LocalizedDateInput type="date" showDayStepper value={endDate} label={t("recurringTransactions.form.endDate")} error={errors.endDate?.message} disabled={isSubmitting} {...register("endDate")} />
        </div>

        <div className="flex flex-col gap-2 rounded-clay-md bg-clay-surface p-3.5 shadow-clay-card border border-clay-border/40">
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-clay-border text-primary-500 focus:ring-primary-400 cursor-pointer"
              disabled={isSubmitting}
              {...register("enableReminder")}
            />
            <span className="text-sm font-semibold text-clay-text flex items-center gap-1.5">
              <span>🔔</span>
              <span>{t("recurringTransactions.form.enableReminder")}</span>
            </span>
          </label>

          {enableReminder && (
            <div className="pt-2 pl-6">
              <Controller
                name="remindDaysBefore"
                control={control}
                render={({ field }) => (
                  <Select
                    options={reminderOptions}
                    disabled={isSubmitting}
                    value={String(field.value ?? (frequency === "DAILY" ? 0 : 2))}
                    onChange={(e) => field.onChange(parseInt(e.target.value, 10))}
                  />
                )}
              />
            </div>
          )}
        </div>

        <Select label={t("recurringTransactions.form.missedRunPolicy")} options={[
          { value: "SKIP", label: t("recurringTransactions.policy.SKIP") },
          { value: "CATCH_UP", label: t("recurringTransactions.policy.CATCH_UP") },
        ]} disabled={isSubmitting} {...register("missedRunPolicy")} />
        <p className="rounded-clay-sm bg-clay-warning-soft p-3 text-xs font-medium text-clay-text shadow-clay-pressed">
          {t("recurringTransactions.form.ledgerNotice")}
        </p>
      </form>
    </Modal>

    <CalculatorModal
      isOpen={isCalculatorOpen}
      onClose={() => setIsCalculatorOpen(false)}
      initialAmount={watch("amount")}
      defaultCurrency={selectedCurrency}
      onApply={(calculatedAmount) => {
        const finalAmount = isVnd ? normalizeAmountInput(calculatedAmount, "VND") : calculatedAmount;
        setValue("amount", finalAmount, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }}
    />
  </>
  );
};
