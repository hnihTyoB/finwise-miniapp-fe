import React, { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { TranslationFunction, useI18n } from "@/i18n";
import { formatMoneyInput, parseMoneyInput, positiveAmountPattern, toLocalDateTime } from "@/lib/money-input";
import { SavingContribution, SavingContributionInput } from "@/types/saving-goal";
import { businessWallTimeToIso } from "@/lib/business-time";

const createSchema = (t: TranslationFunction) => z.object({
  amount: z.string().trim().min(1, t("validation.contributionAmountRequired"))
    .regex(positiveAmountPattern, t("validation.contributionAmountInvalid"))
    .refine((value) => Number(value) > 0, t("validation.contributionAmountInvalid")),
  contributedAt: z.string().min(1, t("validation.contributionDateRequired"))
    .refine((value) => new Date(businessWallTimeToIso(value)).getTime() <= Date.now(), t("validation.contributionDateFuture")),
  note: z.string().max(500, t("validation.contributionNoteMax")),
});

type ContributionFormValues = z.infer<ReturnType<typeof createSchema>>;

interface ContributionFormModalProps {
  isOpen: boolean;
  contribution?: SavingContribution;
  currency: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: SavingContributionInput) => void;
}

function getDefaultValues(contribution?: SavingContribution): ContributionFormValues {
  return {
    amount: contribution?.amount || "",
    contributedAt: toLocalDateTime(contribution?.contributedAt),
    note: contribution?.note || "",
  };
}

export const ContributionFormModal: React.FC<ContributionFormModalProps> = ({
  isOpen,
  contribution,
  currency,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const { intlLocale, t } = useI18n();
  const schema = useMemo(() => createSchema(t), [t]);
  const defaultValues = useMemo(() => getDefaultValues(contribution), [contribution]);
  const formId = contribution ? `edit-contribution-${contribution.id}` : "create-contribution";
  const { control, register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ContributionFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  useEffect(() => {
    if (isOpen) reset(defaultValues);
  }, [defaultValues, isOpen, reset]);

  const contributedAt = watch("contributedAt");
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={contribution ? t("savingGoal.contribution.editTitle") : t("savingGoal.contribution.createTitle")}
        footer={(
          <>
            <Button type="button" variant="ghost" className="px-4 text-sm" disabled={isSubmitting} onClick={onClose}>{t("common.cancel")}</Button>
            <Button type="submit" form={formId} className="px-4 text-sm" disabled={isSubmitting}>
              {isSubmitting ? t("common.saving") : contribution ? t("common.save") : t("savingGoal.contribution.add")}
            </Button>
          </>
        )}
      >
        <form
          id={formId}
          className="flex flex-col gap-4"
          onSubmit={handleSubmit((values) => onSubmit({
            amount: values.amount,
            contributedAt: businessWallTimeToIso(values.contributedAt),
            note: values.note.trim() || null,
          }))}
          noValidate
        >
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <Input
                    label={t("savingGoal.contribution.amount", { currency })}
                    inputMode="decimal"
                    value={formatMoneyInput(field.value, intlLocale)}
                    placeholder={t("savingGoal.contribution.amountPlaceholder")}
                    disabled={isSubmitting}
                    error={errors.amount?.message}
                    onBlur={field.onBlur}
                    onChange={(event) => field.onChange(parseMoneyInput(event.target.value, intlLocale))}
                  />
                )}
              />
            </div>
            <div className="flex flex-col items-center justify-end pb-0.5">
              <CalculatorButton
                id="btn-contribution-calculator"
                onClick={() => setIsCalculatorOpen(true)}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <LocalizedDateInput
            type="datetime-local"
            value={contributedAt}
            max={toLocalDateTime()}
            label={t("savingGoal.contribution.date")}
            disabled={isSubmitting}
            error={errors.contributedAt?.message}
            {...register("contributedAt")}
          />
          <div className="flex flex-col gap-2">
            <label htmlFor={`${formId}-note`} className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("savingGoal.contribution.note")}</label>
            <textarea
              id={`${formId}-note`}
              rows={3}
              maxLength={500}
              disabled={isSubmitting}
              placeholder={t("savingGoal.contribution.notePlaceholder")}
              className="w-full resize-none rounded-clay-sm border border-transparent bg-clay-bg px-4 py-3 font-nunito text-base text-clay-text shadow-clay-pressed transition-all duration-200 ease-in-out placeholder-clay-text-muted/65 focus:border-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
              {...register("note")}
            />
            {errors.note?.message && <span className="px-1 font-nunito text-xs text-clay-expense">{errors.note.message}</span>}
          </div>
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
