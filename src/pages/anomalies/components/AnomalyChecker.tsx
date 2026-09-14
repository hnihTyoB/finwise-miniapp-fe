import React, { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { useEvaluateAnomaly } from "@/hooks/use-anomalies";
import { useCategoryTree } from "@/hooks/use-categories";
import { useWallets } from "@/hooks/use-wallets";
import { TranslationFunction, useI18n } from "@/i18n";
import { getCategoryDisplayName } from "@/lib/category-format";
import { formatMoneyInput, parseMoneyInput, positiveAmountPattern } from "@/lib/money-input";
import { AnomalyEvaluationResult } from "@/types/anomaly";
import { CategoryTreeNode } from "@/types/category";

const createSchema = (t: TranslationFunction) => z.object({
  walletId: z.string().uuid(t("anomalies.validation.walletRequired")),
  categoryId: z.string().uuid(t("anomalies.validation.categoryRequired")),
  amount: z.string()
    .regex(positiveAmountPattern, t("anomalies.validation.amountInvalid"))
    .refine((value) => Number(value) > 0, t("anomalies.validation.amountInvalid")),
});

type AnomalyFormValues = z.infer<ReturnType<typeof createSchema>>;

function flattenCategories(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  return nodes.reduce<CategoryTreeNode[]>(
    (result, node) => [...result, node, ...flattenCategories(node.children)],
    [],
  );
}

export const AnomalyChecker: React.FC = () => {
  const { t, formatCurrency, intlLocale } = useI18n();
  const evaluateMutation = useEvaluateAnomaly();
  const walletsQuery = useWallets({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });
  const categoriesQuery = useCategoryTree({
    type: "EXPENSE",
    source: "ALL",
    includeArchived: false,
  });
  const [result, setResult] = useState<AnomalyEvaluationResult | null>(null);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const schema = useMemo(() => createSchema(t), [t]);
  const categories = flattenCategories(categoriesQuery.data?.data || []);
  const wallets = walletsQuery.data?.data || [];
  const {
    control,
    handleSubmit,
    register,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AnomalyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { walletId: "", categoryId: "", amount: "" },
  });
  const selectedWalletId = watch("walletId");
  const selectedCurrency = wallets.find((wallet) => wallet.id === selectedWalletId)?.currency || "VND";
  const optionsLoading = walletsQuery.isLoading || categoriesQuery.isLoading;
  const optionsError = walletsQuery.isError || categoriesQuery.isError;

  const submitEvaluation = async (values: AnomalyFormValues) => {
    setResult(null);
    try {
      const response = await evaluateMutation.mutateAsync({
        ...values,
        amount: Number(values.amount).toFixed(2),
        type: "EXPENSE",
      });
      setResult(response.data);
    } catch {
      // The mutation error state is rendered below with a retryable form.
    }
  };

  return (
    <Card className="space-y-4 p-5">
      <div>
        <h3 className="clay-title-h3 text-sm text-clay-text">
          {t("anomalies.realtimeCheckerTitle")}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-clay-text-muted">
          {t("anomalies.realtimeCheckerDesc")}
        </p>
      </div>

      {optionsError ? (
        <div className="space-y-3 rounded-clay-sm border border-clay-expense/30 bg-clay-expense-soft p-4 text-center">
          <p className="text-xs font-bold text-clay-expense">{t("anomalies.optionsFetchError")}</p>
          <Button
            type="button"
            variant="secondary"
            className="px-4 text-sm"
            onClick={() => {
              void walletsQuery.refetch();
              void categoriesQuery.refetch();
            }}
          >
            {t("common.retry")}
          </Button>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={handleSubmit(submitEvaluation)} noValidate>
          <Select
            label={t("anomalies.selectWallet")}
            options={[
              { value: "", label: t("anomalies.walletPlaceholder") },
              ...wallets.map((wallet) => ({
                value: wallet.id,
                label: `${wallet.name} (${formatCurrency(Number(wallet.balance), wallet.currency)})`,
              })),
            ]}
            disabled={optionsLoading || evaluateMutation.isPending}
            error={errors.walletId?.message}
            {...register("walletId")}
          />

          <Select
            label={t("anomalies.selectCategory")}
            options={[
              { value: "", label: t("anomalies.categoryPlaceholder") },
              ...categories.map((category) => ({
                value: category.id,
                label: getCategoryDisplayName(category, t),
              })),
            ]}
            disabled={optionsLoading || evaluateMutation.isPending}
            error={errors.categoryId?.message}
            {...register("categoryId")}
          />

          {!optionsLoading && (wallets.length === 0 || categories.length === 0) && (
            <p className="rounded-clay-sm bg-clay-info-soft p-3 text-xs font-semibold text-clay-text">
              {t(wallets.length === 0 ? "anomalies.noWallets" : "anomalies.noCategories")}
            </p>
          )}

          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <Controller
                name="amount"
                control={control}
                render={({ field }) => (
                  <Input
                    label={t("anomalies.amountToTest")}
                    inputMode="decimal"
                    placeholder={t("anomalies.amountPlaceholder")}
                    value={formatMoneyInput(field.value, intlLocale)}
                    disabled={optionsLoading || evaluateMutation.isPending}
                    error={errors.amount?.message}
                    onBlur={field.onBlur}
                    onChange={(event) => field.onChange(parseMoneyInput(event.target.value, intlLocale))}
                  />
                )}
              />
            </div>
            <div className="flex flex-col items-center justify-end pb-0.5">
              <CalculatorButton
                id="btn-anomaly-calculator"
                onClick={() => setIsCalculatorOpen(true)}
                disabled={optionsLoading || evaluateMutation.isPending}
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="secondary"
            fullWidth
            disabled={optionsLoading || evaluateMutation.isPending || wallets.length === 0 || categories.length === 0}
            className="py-2.5 text-sm"
          >
            {evaluateMutation.isPending ? t("common.processing") : t("anomalies.testExpenseBtn")}
          </Button>
        </form>
      )}

      {evaluateMutation.isError && (
        <p role="alert" className="rounded-clay-sm bg-clay-expense-soft p-3 text-xs font-semibold text-clay-expense">
          {t("anomalies.evaluateError")}
        </p>
      )}

      {result && (
        <div
          className={`space-y-2 rounded-clay-sm border p-3.5 text-xs shadow-clay-pressed ${
            result.isAnomaly
              ? "border-clay-expense/40 bg-clay-expense-soft"
              : "border-clay-income/40 bg-clay-income-soft"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className={`font-bold ${result.isAnomaly ? "text-clay-expense" : "text-clay-income"}`}>
              {t(result.isAnomaly ? "anomalies.anomalyDetected" : "anomalies.normalExpense")}
            </span>
            <Badge type={result.isAnomaly ? "expense" : "income"} className="text-[10px]">
              {t("anomalies.score", { score: Math.round(result.anomalyScore * 100) })}
            </Badge>
          </div>
          <p className="text-[11px] leading-relaxed text-clay-text">{result.explanation}</p>
          <div className="grid grid-cols-1 gap-1 border-t border-clay-border/30 pt-1.5 text-[10px] font-medium text-clay-text-muted sm:grid-cols-2">
            <span>
              {t("anomalies.median", {
                amount: formatCurrency(Number(result.metrics.categoryMedian), selectedCurrency),
              })}
            </span>
            <span>{t("anomalies.modifiedZScore", { score: result.metrics.modifiedZScore })}</span>
          </div>
        </div>
      )}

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
