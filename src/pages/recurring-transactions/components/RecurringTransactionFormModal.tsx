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

function numberSeparators(locale: string) {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  return {
    group: parts.find((part) => part.type === "group")?.value || ",",
    decimal: parts.find((part) => part.type === "decimal")?.value || ".",
  };
}

function formatAmount(value: string, locale: string) {
  if (!value) return "";
  const [integer, fraction] = value.split(".");
  const { group, decimal } = numberSeparators(locale);
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return fraction === undefined ? grouped : `${grouped}${decimal}${fraction}`;
}

function parseAmount(value: string, locale: string) {
  const { group, decimal } = numberSeparators(locale);
  const normalized = value.trim().split(group).join("").replace(decimal, ".");
  const [integer = "", fraction] = normalized.split(".", 2);
  const integerDigits = integer.replace(/\D/g, "").slice(0, 16).replace(/^0+(?=\d)/, "") || "0";
  const fractionDigits = fraction?.replace(/\D/g, "").slice(0, 2);
  return fraction === undefined ? integerDigits : `${integerDigits}.${fractionDigits}`;
}

function defaults(schedule?: RecurringTransactionSchedule): FormValues {
  return {
    type: schedule?.type || "EXPENSE",
    amount: schedule?.amount || "",
    walletId: schedule?.walletId || "",
    categoryId: schedule?.categoryId || "",
    description: schedule?.description || "",
    location: schedule?.location || "",
    frequency: schedule?.frequency || "MONTHLY",
    repeatInterval: schedule?.repeatInterval || 1,
    anchorDate: schedule?.anchorDate || todayInBusinessTime(),
    endDate: schedule?.endDate || "",
    missedRunPolicy: schedule?.missedRunPolicy || "SKIP",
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
  const formSchema = useMemo(() => schema(t), [t]);
  const defaultValues = useMemo(() => defaults(schedule), [schedule]);
  const walletsQuery = useWallets({ includeArchived: false, sortBy: "name", order: "asc", page: 1, limit: 100 });
  const categoriesQuery = useCategoryTree({ source: "ALL", includeArchived: false });
  const { control, register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });
  const type = watch("type") as TransactionType;
  const categoryId = watch("categoryId");
  const anchorDate = watch("anchorDate");
  const endDate = watch("endDate");
  const formId = schedule ? `edit-recurring-${schedule.id}` : "create-recurring";
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  useEffect(() => { if (isOpen) reset(defaultValues); }, [defaultValues, isOpen, reset]);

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
                  inputMode="decimal"
                  placeholder={t("transaction.amountPlaceholder")}
                  error={errors.amount?.message}
                  disabled={isSubmitting}
                  className="tabular-nums font-semibold"
                  value={formatAmount(field.value, intlLocale)}
                  onChange={(event) => field.onChange(parseAmount(event.target.value, intlLocale))}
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
        <div className="grid grid-cols-2 gap-3">
          <LocalizedDateInput type="date" value={anchorDate} label={t("recurringTransactions.form.anchorDate")} error={errors.anchorDate?.message} disabled={isSubmitting} {...register("anchorDate")} />
          <LocalizedDateInput type="date" value={endDate} label={t("recurringTransactions.form.endDate")} error={errors.endDate?.message} disabled={isSubmitting} {...register("endDate")} />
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
