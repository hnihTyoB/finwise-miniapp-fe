import React, { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Slider } from "@/components/ui/Slider";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { TranslationFunction, useI18n } from "@/i18n";
import { formatMoneyInput, parseMoneyInput, positiveAmountPattern } from "@/lib/money-input";
import { Perturbation } from "@/types/simulation";

const createSchema = (t: TranslationFunction) => z.object({
  type: z.enum(["RECURRING_INCOME", "RECURRING_EXPENSE"]),
  name: z.string().trim().min(1, t("simulations.validation.nameRequired")).max(100),
  amount: z.string()
    .regex(positiveAmountPattern, t("simulations.validation.amountInvalid"))
    .refine((value) => Number(value) > 0, t("simulations.validation.amountInvalid")),
});

type CustomPerturbationValues = z.infer<ReturnType<typeof createSchema>>;

interface SimulationControlsProps {
  months: number;
  onMonthsChange: (value: number) => void;
  perturbations: Perturbation[];
  onAddPerturbation: (perturbation: Perturbation) => void;
  onRemovePerturbation: (index: number) => void;
  onRun: () => void;
  isLoading: boolean;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  months,
  onMonthsChange,
  perturbations,
  onAddPerturbation,
  onRemovePerturbation,
  onRun,
  isLoading,
}) => {
  const { t, formatNumber, intlLocale } = useI18n();
  const schema = useMemo(() => createSchema(t), [t]);
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CustomPerturbationValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: "RECURRING_EXPENSE", name: "", amount: "" },
  });
  const adjustmentType = watch("type");
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  const submitPerturbation = (values: CustomPerturbationValues) => {
    onAddPerturbation({
      type: values.type,
      name: values.name.trim(),
      amount: Number(values.amount).toFixed(2),
      startMonth: 1,
    });
    reset({ type: values.type, name: "", amount: "" });
  };

  const formatPerturbationValue = (perturbation: Perturbation): string => {
    if (perturbation.amount) {
      return formatNumber(Number(perturbation.amount), { maximumFractionDigits: 2 });
    }
    return t("simulations.percentageChange", {
      percentage: formatNumber(perturbation.percentageDelta ?? 0),
    });
  };

  return (
    <Card className="space-y-5 p-5">
      <div className="space-y-2">
        <div className="flex justify-between gap-3 text-xs font-medium text-clay-text">
          <label htmlFor="simulation-horizon">{t("simulations.simulationHorizon")}</label>
          <span className="font-bold text-clay-primary">
            {t("simulations.monthCount", { months })}
          </span>
        </div>
        <Slider
          id="simulation-horizon"
          value={months}
          min={3}
          max={36}
          step={1}
          decreaseLabel={t("simulations.decreaseHorizon")}
          increaseLabel={t("simulations.increaseHorizon")}
          onValueChange={onMonthsChange}
          disabled={isLoading}
        />
      </div>

      <div className="space-y-2 border-t border-clay-border/40 pt-4">
        <span className="block text-xs font-bold text-clay-text">
          {t("simulations.activeAdjustments")} ({perturbations.length})
        </span>

        {perturbations.length === 0 ? (
          <p className="text-[11px] italic text-clay-text-muted">{t("simulations.noAdjustments")}</p>
        ) : (
          <div className="space-y-2">
            {perturbations.map((perturbation, index) => (
              <div
                key={`${perturbation.type}-${perturbation.name}-${index}`}
                className="flex items-center justify-between gap-3 rounded-clay-sm border border-clay-border/40 bg-clay-bg p-2.5 text-xs shadow-clay-pressed"
              >
                <div className="min-w-0">
                  <span className="block truncate font-bold text-clay-text">{perturbation.name}</span>
                  <span className={`text-[11px] font-semibold ${
                    perturbation.type.includes("INCOME") ? "text-clay-income" : "text-clay-expense"
                  }`}>
                    {formatPerturbationValue(perturbation)}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isLoading}
                  onClick={() => onRemovePerturbation(index)}
                  className="flex-none px-3 py-1 text-xs text-clay-expense"
                >
                  {t("common.delete")}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        className="space-y-3 rounded-clay-sm border border-clay-border/50 bg-clay-bg p-3.5 shadow-clay-pressed"
        onSubmit={handleSubmit(submitPerturbation)}
        noValidate
      >
        <span className="block text-[11px] font-bold text-clay-text">
          {t("simulations.addQuickAdjustment")}
        </span>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={adjustmentType === "RECURRING_INCOME" ? "primary" : "secondary"}
            onClick={() => setValue("type", "RECURRING_INCOME")}
            className="px-2 py-1.5 text-xs"
          > 
            {t("simulations.income")}
          </Button>
          <Button
            type="button"
            variant={adjustmentType === "RECURRING_EXPENSE" ? "primary" : "secondary"}
            onClick={() => setValue("type", "RECURRING_EXPENSE")}
            className="px-2 py-1.5 text-xs"
          >
            {t("simulations.expense")}
          </Button>
        </div>
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <Input
              label={t("simulations.adjustmentName")}
              placeholder={t("simulations.descPlaceholder")}
              maxLength={100}
              disabled={isLoading}
              error={errors.name?.message}
              {...field}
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
                  label={t("simulations.adjustmentAmount")}
                  inputMode="decimal"
                  placeholder={t("simulations.amountPlaceholder")}
                  value={formatMoneyInput(field.value, intlLocale)}
                  disabled={isLoading}
                  error={errors.amount?.message}
                  onBlur={field.onBlur}
                  onChange={(event) => field.onChange(parseMoneyInput(event.target.value, intlLocale))}
                />
              )}
            />
          </div>
          <div className="flex flex-col items-center justify-end pb-0.5">
            <CalculatorButton
              id="btn-simulation-calculator"
              onClick={() => setIsCalculatorOpen(true)}
              disabled={isLoading}
            />
          </div>
        </div>
        <Button type="submit" variant="secondary" fullWidth disabled={isLoading} className="py-2 text-sm">
          {t("simulations.addAdjustmentBtn")}
        </Button>
      </form>

      <Button
        type="button"
        variant="primary"
        fullWidth
        onClick={onRun}
        disabled={isLoading || perturbations.length === 0}
        className="py-3"
      >
        {isLoading ? t("common.processing") : t("simulations.runSimulationBtn")}
      </Button>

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
    </Card>
  );
};
