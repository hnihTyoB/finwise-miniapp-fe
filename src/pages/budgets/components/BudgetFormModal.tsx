import React, { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Slider } from "@/components/ui/Slider";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { RefreshIcon } from "@/components/ui/icons";
import { useCategoryTree } from "@/hooks/use-categories";
import { TranslationFunction, useI18n } from "@/i18n";
import { getCategoryDisplayName } from "@/lib/category-format";
import { Budget, BudgetPeriod, BudgetType, CreateBudgetInput } from "@/types/budget";
import { CategoryTreeNode } from "@/types/category";
import { instantToBusinessDate, todayInBusinessTime } from "@/lib/business-time";

const amountPattern = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

function getNumberSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  return {
    group: parts.find((part) => part.type === "group")?.value || ",",
    decimal: parts.find((part) => part.type === "decimal")?.value || ".",
  };
}

function formatAmountInput(value: string, locale: string): string {
  if (!value) return value;
  const [integerPart, decimalPart] = value.split(".");
  const { group, decimal } = getNumberSeparators(locale);
  const groupedInteger = (integerPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return `${groupedInteger}${decimalPart !== undefined ? `${decimal}${decimalPart}` : ""}`;
}

function parseAmountInput(value: string, locale: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) return "";

  const { group, decimal } = getNumberSeparators(locale);
  let integerDisplay = trimmedValue;
  let decimalDisplay: string | undefined;

  if (trimmedValue.includes(decimal)) {
    [integerDisplay, decimalDisplay] = trimmedValue.split(group).join("").split(decimal, 2);
  } else if (/^\d+[.,]\d{0,2}$/.test(trimmedValue)) {
    const separatorIndex = Math.max(trimmedValue.lastIndexOf("."), trimmedValue.lastIndexOf(","));
    integerDisplay = trimmedValue.slice(0, separatorIndex);
    decimalDisplay = trimmedValue.slice(separatorIndex + 1);
  } else {
    integerDisplay = trimmedValue.split(group).join("");
  }

  const integerDigits = integerDisplay.replace(/\D/g, "").slice(0, 16);
  const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, "") || "0";
  const decimalDigits = decimalDisplay?.replace(/\D/g, "").slice(0, 2);
  return `${normalizedInteger}${decimalDisplay !== undefined ? `.${decimalDigits}` : ""}`;
}

function localDate(value?: string): string {
  if (!value) return todayInBusinessTime();
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : instantToBusinessDate(value);
}

function toIsoDate(value: string): string {
  return value;
}

function flattenExpenseCategories(nodes: CategoryTreeNode[], depth = 0): Array<{ category: CategoryTreeNode; depth: number }> {
  return nodes.flatMap((node) => [
    ...(node.type === "EXPENSE" && !node.isArchived ? [{ category: node, depth }] : []),
    ...flattenExpenseCategories(node.children, depth + 1),
  ]);
}

const createSchema = (t: TranslationFunction) => z.object({
  name: z.string().trim().min(1, t("validation.budgetNameRequired")).max(100, t("validation.budgetNameMax")),
  amount: z.string().trim().min(1, t("validation.budgetAmountRequired"))
    .regex(amountPattern, t("validation.budgetAmountInvalid"))
    .refine((value) => Number(value) > 0, t("validation.budgetAmountInvalid")),
  currency: z.string()
    .length(3, t("validation.currencyLength"))
    .regex(/^[A-Za-z]{3}$/, t("validation.currencyLetters")),
  type: z.enum(["OVERALL", "CATEGORY"]),
  period: z.enum(["CUSTOM", "WEEKLY", "MONTHLY", "YEARLY"]),
  categoryId: z.string(),
  startDate: z.string().min(1, t("validation.budgetStartDateRequired")),
  endDate: z.string(),
  alertThreshold: z.number().min(1).max(100),
  isRecurring: z.boolean(),
  rolloverMode: z.enum(["RESET", "ROLLOVER_SURPLUS", "ROLLOVER_DEFICIT", "ROLLOVER_NET"]),
}).superRefine((values, context) => {
  if (values.type === "CATEGORY" && !values.categoryId) {
    context.addIssue({ code: "custom", path: ["categoryId"], message: t("validation.budgetCategoryRequired") });
  }
  if (values.period === "CUSTOM" && !values.endDate) {
    context.addIssue({ code: "custom", path: ["endDate"], message: t("validation.budgetEndDateRequired") });
  }
  if (values.endDate && values.startDate && values.endDate < values.startDate) {
    context.addIssue({ code: "custom", path: ["endDate"], message: t("validation.budgetEndDateAfterStart") });
  }
});

type BudgetFormValues = z.infer<ReturnType<typeof createSchema>>;

interface BudgetFormModalProps {
  isOpen: boolean;
  budget?: Budget;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateBudgetInput) => void;
}

export const BudgetFormModal: React.FC<BudgetFormModalProps> = ({
  isOpen,
  budget,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const { intlLocale, t } = useI18n();
  const categoriesQuery = useCategoryTree({ type: "EXPENSE", source: "ALL", includeArchived: false });
  const schema = useMemo(() => createSchema(t), [t]);
  const defaultValues = useMemo<BudgetFormValues>(() => ({
    name: budget?.name || "",
    amount: budget?.amount || "",
    currency: budget?.currency || "VND",
    type: budget?.type || "CATEGORY",
    period: budget?.period || "MONTHLY",
    categoryId: budget?.categoryId || "",
    startDate: localDate(budget?.startDate),
    endDate: budget?.period === "CUSTOM" ? localDate(budget.endDate) : "",
    alertThreshold: Number(budget?.alertThreshold || 80),
    isRecurring: budget ? Boolean(budget.isRecurring) : true,
    rolloverMode: budget?.rolloverMode || "RESET",
  }), [budget]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<BudgetFormValues>({ resolver: zodResolver(schema), defaultValues });

  useEffect(() => {
    if (isOpen) reset(defaultValues);
  }, [defaultValues, isOpen, reset]);

  const selectedType = watch("type") as BudgetType;
  const selectedPeriod = watch("period") as BudgetPeriod;
  const selectedStartDate = watch("startDate");
  const selectedEndDate = watch("endDate");
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  useEffect(() => {
    if (selectedType === "OVERALL") {
      setValue("categoryId", "", { shouldValidate: false });
    }
  }, [selectedType, setValue]);

  useEffect(() => {
    if (selectedPeriod !== "CUSTOM") {
      setValue("endDate", "", { shouldValidate: false });
    }
  }, [selectedPeriod, setValue]);

  const categoryOptions = useMemo(() => {
    const options = flattenExpenseCategories(categoriesQuery.data?.data || []);
    const mapped = options.map(({ category, depth }) => ({
      value: category.id,
      label: `${"— ".repeat(Math.min(depth, 3))}${getCategoryDisplayName(category, t)}`,
    }));

    if (budget?.category && !mapped.some((option) => option.value === budget.category?.id)) {
      mapped.unshift({ value: budget.category.id, label: getCategoryDisplayName(budget.category, t) });
    }

    return [{ value: "", label: t("budget.form.selectCategory") }, ...mapped];
  }, [budget, categoriesQuery.data?.data, t]);

  const submitForm = (values: BudgetFormValues) => {
    const isRecurring = values.period !== "CUSTOM" && values.isRecurring;
    onSubmit({
      name: values.name.trim(),
      amount: values.amount,
      currency: values.currency.toUpperCase(),
      type: values.type,
      period: values.period,
      categoryId: values.type === "CATEGORY" ? values.categoryId : null,
      startDate: toIsoDate(values.startDate),
      ...(values.period === "CUSTOM" ? { endDate: toIsoDate(values.endDate) } : {}),
      alertThreshold: String(values.alertThreshold),
      isRecurring,
      autoRenew: isRecurring,
      rolloverMode: isRecurring ? values.rolloverMode : "RESET",
    });
  };

  const formId = budget ? `edit-budget-${budget.id}` : "create-budget";

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={budget ? t("budget.form.editTitle") : t("budget.form.createTitle")}
      footer={(
        <>
          <Button variant="ghost" className="px-4 text-sm" disabled={isSubmitting} onClick={onClose}>{t("common.cancel")}</Button>
          <Button type="submit" form={formId} className="px-4 text-sm" disabled={isSubmitting || (selectedType === "CATEGORY" && categoriesQuery.isLoading)}>
            {isSubmitting ? t("common.saving") : budget ? t("budget.form.saveChanges") : t("budget.create")}
          </Button>
        </>
      )}
    >
      <form id={formId} className="flex flex-col gap-4" onSubmit={handleSubmit(submitForm)} noValidate>
        <Input
          label={t("budget.form.name")}
          placeholder={t("budget.form.namePlaceholder")}
          maxLength={100}
          error={errors.name?.message}
          {...register("name")}
        />

        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <Input
                  label={t("budget.form.amount")}
                  inputMode="decimal"
                  placeholder={t("budget.form.amountPlaceholder")}
                  value={formatAmountInput(field.value, intlLocale)}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(parseAmountInput(event.target.value, intlLocale))}
                  error={errors.amount?.message}
                />
              )}
            />
          </div>
          <div className="w-[110px] shrink-0">
            <Controller
              name="currency"
              control={control}
              render={({ field }) => (
                <Input
                  label={t("budget.form.currency")}
                  value={field.value}
                  maxLength={3}
                  autoCapitalize="characters"
                  placeholder="VND"
                  error={errors.currency?.message}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(event.target.value.replace(/[^A-Za-z]/g, "").toUpperCase())}
                />
              )}
            />
          </div>
          <div className="flex flex-col items-center justify-end pb-0.5">
            <CalculatorButton
              id="btn-budget-calculator"
              onClick={() => setIsCalculatorOpen(true)}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label={t("budget.form.type")}
            options={[
              { value: "CATEGORY", label: t("budget.type.category") },
              { value: "OVERALL", label: t("budget.type.overall") },
            ]}
            error={errors.type?.message}
            {...register("type")}
          />
          <Select
            label={t("budget.form.period")}
            options={[
              { value: "WEEKLY", label: t("budget.period.weekly") },
              { value: "MONTHLY", label: t("budget.period.monthly") },
              { value: "YEARLY", label: t("budget.period.yearly") },
              { value: "CUSTOM", label: t("budget.period.custom") },
            ]}
            error={errors.period?.message}
            {...register("period")}
          />
        </div>

        {selectedType === "CATEGORY" && (
          <div>
            <Select
              label={t("budget.form.category")}
              options={categoryOptions}
              disabled={categoriesQuery.isLoading}
              error={errors.categoryId?.message}
              {...register("categoryId")}
            />
            {categoriesQuery.isError && <p className="mt-2 px-1 font-nunito text-xs text-clay-expense">{t("budget.form.categoryLoadFailed")}</p>}
          </div>
        )}

        <div className={`grid grid-cols-1 gap-3 ${selectedPeriod === "CUSTOM" ? "sm:grid-cols-2" : ""}`}>
          <LocalizedDateInput type="date" value={selectedStartDate} label={t("budget.form.startDate")} error={errors.startDate?.message} {...register("startDate")} />
          {selectedPeriod === "CUSTOM" && (
            <LocalizedDateInput type="date" value={selectedEndDate} label={t("budget.form.endDate")} error={errors.endDate?.message} {...register("endDate")} />
          )}
        </div>
        {selectedPeriod !== "CUSTOM" && <p className="-mt-2 px-1 clay-caption">{t("budget.form.autoEndDateHint")}</p>}

        {selectedPeriod !== "CUSTOM" && (
          <div className="flex flex-col gap-3 rounded-clay-sm bg-clay-bg p-4 shadow-clay-pressed">
            <label className="flex cursor-pointer items-center justify-between">
              <div className="pr-3">
                <div className="flex items-center gap-2">
                  <span className="font-nunito text-sm font-bold text-clay-text">
                    {t("budget.form.autoRenew")}
                  </span>
                  <RefreshIcon size={14} className="shrink-0 text-clay-primary" />
                </div>
                <p className="clay-caption mt-0.5">
                  {t("budget.form.autoRenewHint")}
                </p>
              </div>
              <input
                type="checkbox"
                className="h-5 w-5 cursor-pointer accent-clay-primary rounded"
                {...register("isRecurring")}
              />
            </label>

            {watch("isRecurring") && (
              <div className="mt-1 flex flex-col gap-2 border-t border-clay-border/40 pt-3">
                <p className="font-nunito text-xs font-bold text-clay-text-muted">
                  {t("budget.form.rolloverModeLabel")}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    { mode: "RESET", label: t("budget.rollover.reset"), desc: t("budget.rollover.resetDesc") },
                    { mode: "ROLLOVER_SURPLUS", label: t("budget.rollover.surplus"), desc: t("budget.rollover.surplusDesc") },
                    { mode: "ROLLOVER_NET", label: t("budget.rollover.net"), desc: t("budget.rollover.netDesc") },
                  ].map((item) => (
                    <label
                      key={item.mode}
                      className={`flex cursor-pointer flex-col gap-1 rounded-clay-sm p-2.5 transition-all duration-200 border ${
                        watch("rolloverMode") === item.mode
                          ? "bg-clay-primary/15 border-clay-primary shadow-clay-raised"
                          : "bg-clay-surface border-transparent shadow-clay-pressed"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          value={item.mode}
                          className="h-4 w-4 accent-clay-primary"
                          {...register("rolloverMode")}
                        />
                        <span className="font-nunito text-xs font-bold text-clay-text">
                          {item.label}
                        </span>
                      </div>
                      <span className="clay-caption text-[11px] leading-tight">
                        {item.desc}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <Controller
          name="alertThreshold"
          control={control}
          render={({ field }) => (
            <div className="rounded-clay-sm bg-clay-bg p-4 shadow-clay-pressed">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <label htmlFor={`${formId}-threshold`} className="font-nunito text-sm font-bold text-clay-text">{t("budget.form.alertThreshold")}</label>
                  <p className="clay-caption">{t("budget.form.alertThresholdHint")}</p>
                </div>
                <span className="font-baloo text-xl font-bold text-clay-warning">{field.value}%</span>
              </div>
              <Slider
                id={`${formId}-threshold`}
                min={1}
                max={100}
                step={1}
                buttonStep={5}
                value={field.value}
                disabled={isSubmitting}
                decreaseLabel={t("budget.form.decreaseThreshold")}
                increaseLabel={t("budget.form.increaseThreshold")}
                onValueChange={field.onChange}
              />
            </div>
          )}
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
