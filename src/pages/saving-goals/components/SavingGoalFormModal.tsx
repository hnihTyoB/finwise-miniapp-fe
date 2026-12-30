import React, { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { TranslationFunction, useI18n } from "@/i18n";
import { formatMoneyInput, parseMoneyInput, positiveAmountPattern, toLocalDate } from "@/lib/money-input";
import { CreateSavingGoalInput, SavingGoal } from "@/types/saving-goal";
import { addCalendarDays, todayInBusinessTime } from "@/lib/business-time";

const GOAL_COLORS = ["#16A34A", "#0D9488", "#3B82F6", "#6366F1", "#A855F7", "#EC4899", "#EF4444", "#F97316", "#EAB308", "#64748B"];
const GOAL_ICONS = ["laptop", "plane", "home", "car", "graduation-cap", "gift"];

function tomorrow(): string {
  return addCalendarDays(todayInBusinessTime(), 1);
}

const createSchema = (t: TranslationFunction, currentDate?: string) => z.object({
  name: z.string().trim().min(1, t("validation.goalNameRequired")).max(100, t("validation.goalNameMax")),
  targetAmount: z.string().trim().min(1, t("validation.goalAmountRequired"))
    .regex(positiveAmountPattern, t("validation.goalAmountInvalid"))
    .refine((value) => Number(value) > 0, t("validation.goalAmountInvalid")),
  currency: z.string().length(3, t("validation.currencyLength")).regex(/^[A-Za-z]{3}$/, t("validation.currencyLetters")),
  targetDate: z.string().min(1, t("validation.goalDateRequired"))
    .refine((value) => value === currentDate || value >= todayInBusinessTime(), t("validation.goalDateFuture")),
  description: z.string().max(500, t("validation.descriptionMax")),
  icon: z.string().min(1).max(100),
  color: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, t("validation.colorInvalid")),
});

type SavingGoalFormValues = z.infer<ReturnType<typeof createSchema>>;

interface SavingGoalFormModalProps {
  isOpen: boolean;
  goal?: SavingGoal;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateSavingGoalInput) => void;
}

function getDefaultValues(goal?: SavingGoal): SavingGoalFormValues {
  return {
    name: goal?.name || "",
    targetAmount: goal?.targetAmount || "",
    currency: goal?.currency || "VND",
    targetDate: goal ? toLocalDate(goal.targetDate) : tomorrow(),
    description: goal?.description || "",
    icon: goal?.icon || "gift",
    color: goal?.color || "#8B7CF6",
  };
}

export const SavingGoalFormModal: React.FC<SavingGoalFormModalProps> = ({
  isOpen,
  goal,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const { intlLocale, t } = useI18n();
  const currentDate = goal ? toLocalDate(goal.targetDate) : undefined;
  const schema = useMemo(() => createSchema(t, currentDate), [currentDate, t]);
  const defaultValues = useMemo(() => getDefaultValues(goal), [goal]);
  const formId = goal ? `edit-saving-goal-${goal.id}` : "create-saving-goal";
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SavingGoalFormValues>({ resolver: zodResolver(schema), defaultValues });

  useEffect(() => {
    if (isOpen) reset(defaultValues);
  }, [defaultValues, isOpen, reset]);

  const selectedIcon = watch("icon");
  const selectedColor = watch("color");
  const selectedTargetDate = watch("targetDate");
  const currencyLocked = Boolean(goal && goal.progress.contributionCount > 0);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  const submitForm = (values: SavingGoalFormValues) => {
    onSubmit({
      name: values.name.trim(),
      targetAmount: values.targetAmount,
      currency: values.currency.toUpperCase(),
      targetDate: values.targetDate,
      description: values.description.trim() || null,
      icon: values.icon,
      color: values.color,
    });
  };

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={goal ? t("savingGoal.form.editTitle") : t("savingGoal.form.createTitle")}
      footer={(
        <>
          <Button type="button" variant="ghost" className="px-4 text-sm" disabled={isSubmitting} onClick={onClose}>{t("common.cancel")}</Button>
          <Button type="submit" form={formId} className="px-4 text-sm" disabled={isSubmitting}>
            {isSubmitting ? t("common.saving") : goal ? t("savingGoal.form.saveChanges") : t("savingGoal.create")}
          </Button>
        </>
      )}
    >
      <form id={formId} className="flex flex-col gap-4" onSubmit={handleSubmit(submitForm)} noValidate>
        <div className="flex items-center gap-3 rounded-clay bg-clay-bg p-3 shadow-clay-pressed">
          <CategoryArtwork icon={selectedIcon} color={selectedColor} />
          <div>
            <p className="font-baloo font-bold text-clay-text">{t("savingGoal.form.preview")}</p>
            <p className="clay-caption">{t("savingGoal.form.previewHint")}</p>
          </div>
        </div>

        <Input label={t("savingGoal.form.name")} placeholder={t("savingGoal.form.namePlaceholder")} maxLength={100} disabled={isSubmitting} error={errors.name?.message} {...register("name")} />

        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <Controller
              name="targetAmount"
              control={control}
              render={({ field }) => (
                <Input
                  label={t("savingGoal.form.targetAmount")}
                  inputMode="decimal"
                  placeholder={t("savingGoal.form.amountPlaceholder")}
                  value={formatMoneyInput(field.value, intlLocale)}
                  disabled={isSubmitting}
                  error={errors.targetAmount?.message}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(parseMoneyInput(event.target.value, intlLocale))}
                />
              )}
            />
          </div>
          <div className="w-[105px] shrink-0">
            <Controller
              name="currency"
              control={control}
              render={({ field }) => (
                <Input
                  label={t("savingGoal.form.currency")}
                  value={field.value}
                  maxLength={3}
                  autoCapitalize="characters"
                  disabled={isSubmitting || currencyLocked}
                  error={errors.currency?.message}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(event.target.value.replace(/[^A-Za-z]/g, "").toUpperCase())}
                />
              )}
            />
          </div>
          <div className="flex flex-col items-center justify-end pb-0.5">
            <CalculatorButton
              id="btn-saving-goal-calculator"
              onClick={() => setIsCalculatorOpen(true)}
              disabled={isSubmitting}
            />
          </div>
        </div>
        {currencyLocked && <p className="-mt-2 px-1 clay-caption">{t("savingGoal.form.currencyLocked")}</p>}

        <LocalizedDateInput type="date" showDayStepper value={selectedTargetDate} min={goal ? undefined : tomorrow()} label={t("savingGoal.form.targetDate")} disabled={isSubmitting} error={errors.targetDate?.message} {...register("targetDate")} />

        <div className="flex flex-col gap-2">
          <label htmlFor={`${formId}-description`} className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("savingGoal.form.description")}</label>
          <textarea
            id={`${formId}-description`}
            rows={3}
            maxLength={500}
            disabled={isSubmitting}
            placeholder={t("savingGoal.form.descriptionPlaceholder")}
            className="w-full resize-none rounded-clay-sm border border-transparent bg-clay-bg px-4 py-3 font-nunito text-base text-clay-text shadow-clay-pressed transition-all duration-200 ease-in-out placeholder-clay-text-muted/65 focus:border-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
            {...register("description")}
          />
          {errors.description?.message && <span className="px-1 font-nunito text-xs text-clay-expense">{errors.description.message}</span>}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("savingGoal.form.icon")}</legend>
          <div className="grid grid-cols-6 gap-2">
            {GOAL_ICONS.map((icon) => (
              <button
                key={icon}
                type="button"
                aria-label={t(`savingGoal.icons.${icon}`)}
                aria-pressed={selectedIcon === icon}
                disabled={isSubmitting}
                className={`flex justify-center rounded-clay-sm p-1.5 transition-all duration-200 ease-in-out ${selectedIcon === icon ? "bg-clay-primary/20 shadow-clay-pressed" : "bg-clay-bg shadow-clay-raised"}`}
                onClick={() => setValue("icon", icon, { shouldValidate: true })}
              >
                <CategoryArtwork icon={icon} color={selectedColor} size="sm" />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("savingGoal.form.color")}</legend>
          <div className="flex flex-wrap gap-3 px-1">
            {GOAL_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={t("savingGoal.form.chooseColor", { color })}
                aria-pressed={selectedColor === color}
                disabled={isSubmitting}
                className={`h-9 w-9 rounded-full border-2 transition-all duration-200 ease-in-out ${selectedColor === color ? "scale-110 border-clay-text shadow-clay-raised" : "border-clay-highlight/70"}`}
                style={{ backgroundColor: color }}
                onClick={() => setValue("color", color, { shouldValidate: true })}
              />
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>

    <CalculatorModal
      isOpen={isCalculatorOpen}
      onClose={() => setIsCalculatorOpen(false)}
      initialAmount={watch("targetAmount")}
      onApply={(calculatedAmount) => {
        setValue("targetAmount", calculatedAmount, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }}
    />
  </>
  );
};
