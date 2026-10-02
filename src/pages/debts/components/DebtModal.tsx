import React, { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSnackbar } from "zmp-ui";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { useCreateDebt, useDebtPreview } from "@/hooks/use-debts";
import { useWallets } from "@/hooks/use-wallets";
import { TranslationFunction, useI18n } from "@/i18n";
import { todayInBusinessTime } from "@/lib/business-time";
import { formatAmountInput, parseAmountInput } from "@/lib/money-input";
import { TrendingDownIcon, TrendingUpIcon } from "@/components/ui/icons";
import { AmortizationMethod, DebtType } from "@/types/debt";
import { getErrorMessage } from "@/lib/error-message";

const createDebtFormSchema = (t: TranslationFunction) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, t("debts.validation.nameRequired"))
      .max(100, t("debts.validation.max100")),
    counterparty: z
      .string()
      .trim()
      .min(1, t("debts.validation.counterpartyRequired"))
      .max(100, t("debts.validation.max100")),
    type: z.enum(["DEBT_PAYABLE", "LOAN_RECEIVABLE"] as const),
    method: z.enum(["REDUCING_BALANCE", "FIXED_ANNUITY", "INTEREST_ONLY"] as const),
    principal: z
      .string()
      .trim()
      .min(1, t("debts.validation.principalRequired"))
      .refine((val) => Number(val) > 0, t("debts.validation.principalPositive")),
    annualInterestRate: z
      .number()
      .min(0, t("debts.validation.interestRateMin"))
      .max(100, t("debts.validation.interestRateMax")),
    termMonths: z
      .number()
      .int(t("debts.validation.termMonthsInt"))
      .min(1, t("debts.validation.termMonthsMin"))
      .max(360, t("debts.validation.termMonthsMax")),
    startDate: z.string().min(1, t("debts.validation.startDateRequired")),
    walletId: z.string().optional(),
    notes: z.string().max(500, t("debts.validation.notesMax")).optional(),
  });

type DebtFormValues = z.infer<ReturnType<typeof createDebtFormSchema>>;

export interface DebtModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "create" | "simulator";
}

export const DebtModal: React.FC<DebtModalProps> = ({
  isOpen,
  onClose,
  initialMode = "create",
}) => {
  const { t, formatCurrency, formatDate, locale } = useI18n();
  const { openSnackbar } = useSnackbar();

  const isSimulator = initialMode === "simulator";

  // Active inner tab: "config" vs "preview" (only used in simulator mode)
  const [activeTab, setActiveTab] = useState<string>(
    isSimulator ? "preview" : "config",
  );

  const schema = useMemo(() => createDebtFormSchema(t), [t]);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<DebtFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      counterparty: "",
      type: "DEBT_PAYABLE",
      method: "REDUCING_BALANCE",
      principal: "20000000",
      annualInterestRate: 10,
      termMonths: 12,
      startDate: todayInBusinessTime(),
      walletId: "",
      notes: "",
    },
  });

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab(isSimulator ? "preview" : "config");
      reset({
        name: "",
        counterparty: "",
        type: "DEBT_PAYABLE",
        method: "REDUCING_BALANCE",
        principal: "20000000",
        annualInterestRate: 10,
        termMonths: 12,
        startDate: todayInBusinessTime(),
        walletId: "",
        notes: "",
      });
    }
  }, [isOpen, isSimulator, reset]);

  // Watched form fields for live preview calculation
  const watchedType = watch("type");
  const watchedMethod = watch("method");
  const watchedPrincipal = watch("principal");
  const watchedRate = watch("annualInterestRate");
  const watchedTerm = watch("termMonths");
  const watchedStartDate = watch("startDate");

  const numericPrincipal = Number(watchedPrincipal) || 0;
  const numericRate = Number(watchedRate) || 0;
  const numericTerm = Number(watchedTerm) || 1;

  // Wallets query for dropdown
  const walletsQuery = useWallets({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });

  const walletOptions = useMemo(
    () => [
      { value: "", label: t("debts.modal.selectWallet") },
      ...(walletsQuery.data?.data || []).map((w) => ({
        value: w.id,
        label: `${w.name} (${Number(w.balance).toLocaleString("vi-VN")} ${w.currency})`,
      })),
    ],
    [walletsQuery.data?.data, t],
  );

  // Live preview query (only enabled in simulator mode)
  const previewQuery = useDebtPreview(
    {
      principal: numericPrincipal,
      annualInterestRate: numericRate,
      termMonths: numericTerm,
      startDate: watchedStartDate || todayInBusinessTime(),
      method: watchedMethod,
    },
    isOpen && isSimulator,
  );

  const createDebtMutation = useCreateDebt();

  const onSubmit = async (values: DebtFormValues) => {
    try {
      await createDebtMutation.mutateAsync({
        name: values.name.trim(),
        counterparty: values.counterparty.trim(),
        type: values.type,
        method: values.method,
        principal: Number(values.principal),
        annualInterestRate: Number(values.annualInterestRate),
        termMonths: Number(values.termMonths),
        startDate: values.startDate,
        walletId: values.walletId ? values.walletId : null,
        notes: values.notes?.trim() || null,
      });

      openSnackbar({
        text: t("debts.modal.successToast"),
        type: "success",
      });

      onClose();
    } catch (err: unknown) {
      const errorMessage = getErrorMessage(err, t("debts.modal.createFailed"));
      openSnackbar({
        text: errorMessage,
        type: "error",
      });
    }
  };

  const isPayable = watchedType === "DEBT_PAYABLE";
  const previewData = previewQuery.data?.data;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isSimulator
          ? t("debts.modal.simulatorTitle")
          : t("debts.modal.createTitle")
      }
      footer={
        <div className="flex w-full items-center justify-end gap-2 pt-2 border-t border-clay-text-muted/10">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={createDebtMutation.isPending}
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit(onSubmit)}
            disabled={createDebtMutation.isPending}
            className="gap-1.5"
          >
            {createDebtMutation.isPending
              ? t("debts.modal.submitting")
              : t("debts.modal.submitBtn")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Navigation Tabs between Configuration & Preview Table (only in simulator mode) */}
        {isSimulator && (
          <Tabs
            tabs={[
              { key: "config", label: t("debts.modal.configTab") },
              { key: "preview", label: t("debts.modal.previewTab") },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        )}

        {!isSimulator || activeTab === "config" ? (
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3.5">
            {/* Type Switcher: Tôi nợ vs Cho vay */}
            <div className="flex flex-col gap-1.5">
              <label className="font-nunito font-semibold text-sm text-clay-text px-1">
                {t("debts.modal.type")}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setValue("type", "DEBT_PAYABLE")}
                  className={`p-2.5 rounded-clay-sm text-xs sm:text-sm font-baloo font-bold transition-all duration-200 border flex items-center justify-center gap-1.5 ${
                    isPayable
                      ? "bg-clay-expense text-white shadow-clay-raised border-clay-highlight/40"
                      : "bg-clay-bg text-clay-text-muted hover:text-clay-text shadow-clay-pressed border-transparent"
                  }`}
                >
                  <TrendingDownIcon size={16} />
                  <span>{t("debts.modal.typePayable")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setValue("type", "LOAN_RECEIVABLE")}
                  className={`p-2.5 rounded-clay-sm text-xs sm:text-sm font-baloo font-bold transition-all duration-200 border flex items-center justify-center gap-1.5 ${
                    !isPayable
                      ? "bg-clay-income text-clay-on-status shadow-clay-raised border-clay-highlight/40"
                      : "bg-clay-bg text-clay-text-muted hover:text-clay-text shadow-clay-pressed border-transparent"
                  }`}
                >
                  <TrendingUpIcon size={16} />
                  <span>{t("debts.modal.typeReceivable")}</span>
                </button>
              </div>
            </div>

            {/* Name & Counterparty */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    label={t("debts.modal.name")}
                    placeholder={t("debts.modal.namePlaceholder")}
                    error={errors.name?.message}
                  />
                )}
              />
              <Controller
                name="counterparty"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    label={t("debts.modal.counterparty")}
                    placeholder={t("debts.modal.counterpartyPlaceholder")}
                    error={errors.counterparty?.message}
                  />
                )}
              />
            </div>

            {/* Principal & Annual Interest Rate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Controller
                name="principal"
                control={control}
                render={({ field }) => (
                  <Input
                    label={t("debts.modal.principal")}
                    placeholder="20,000,000"
                    value={formatAmountInput(field.value, locale, "VND")}
                    onChange={(e) => {
                      const raw = parseAmountInput(e.target.value, locale, "VND");
                      field.onChange(raw);
                    }}
                    error={errors.principal?.message}
                    endAdornment={
                      <span className="text-xs font-bold text-clay-text-muted">VNĐ</span>
                    }
                  />
                )}
              />
              <Controller
                name="annualInterestRate"
                control={control}
                render={({ field }) => (
                  <Input
                    label={t("debts.modal.interestRate")}
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    error={errors.annualInterestRate?.message}
                    endAdornment={
                      <span className="text-xs font-bold text-clay-text-muted">
                        {t("debts.modal.rateUnit")}
                      </span>
                    }
                  />
                )}
              />
            </div>

            {/* Term Months & Start Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Controller
                name="termMonths"
                control={control}
                render={({ field }) => (
                  <Input
                    label={t("debts.modal.termMonths")}
                    type="number"
                    min="1"
                    max="360"
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    error={errors.termMonths?.message}
                    endAdornment={
                      <span className="text-xs font-bold text-clay-text-muted">
                        {t("debts.modal.termUnit")}
                      </span>
                    }
                  />
                )}
              />
              <Controller
                name="startDate"
                control={control}
                render={({ field }) => (
                  <LocalizedDateInput
                    label={t("debts.modal.startDate")}
                    type="date"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    error={errors.startDate?.message}
                  />
                )}
              />
            </div>

            {/* Amortization Method Selector */}
            <Controller
              name="method"
              control={control}
              render={({ field }) => (
                <Select
                  label={t("debts.modal.method")}
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value as AmortizationMethod)}
                  options={[
                    {
                      value: "REDUCING_BALANCE",
                      label: t("debts.methods.reducingBalance"),
                    },
                    {
                      value: "FIXED_ANNUITY",
                      label: t("debts.methods.fixedAnnuity"),
                    },
                    {
                      value: "INTEREST_ONLY",
                      label: t("debts.methods.interestOnly"),
                    },
                  ]}
                />
              )}
            />

            {/* Linked Wallet */}
            <Controller
              name="walletId"
              control={control}
              render={({ field }) => (
                <Select
                  label={t("debts.modal.wallet")}
                  value={field.value || ""}
                  onChange={(e) => field.onChange(e.target.value)}
                  options={walletOptions}
                />
              )}
            />

            {/* Notes */}
            <Controller
              name="notes"
              control={control}
              render={({ field }) => (
                <div className="flex flex-col gap-1.5">
                  <label className="font-nunito font-semibold text-sm text-clay-text px-1">
                    {t("debts.modal.notes")}
                  </label>
                  <textarea
                    rows={2}
                    value={field.value || ""}
                    onChange={(e) => field.onChange(e.target.value)}
                    placeholder={t("debts.modal.notesPlaceholder")}
                    className="w-full bg-clay-bg text-clay-text font-nunito text-sm px-4 py-2.5 rounded-clay-sm shadow-clay-pressed border border-transparent focus:outline-none focus:border-clay-primary transition-all duration-200 resize-none"
                  />
                  {errors.notes && (
                    <span className="font-nunito text-xs text-clay-expense px-1">
                      {errors.notes.message}
                    </span>
                  )}
                </div>
              )}
            />
          </form>
        ) : (
          /* Live Simulator Preview Tab */
          <div className="flex flex-col gap-3">
            {previewData ? (
              <>
                {/* Method quick-switch pill buttons inside preview */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {(
                    [
                      "REDUCING_BALANCE",
                      "FIXED_ANNUITY",
                      "INTEREST_ONLY",
                    ] as AmortizationMethod[]
                  ).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setValue("method", m)}
                      className={`px-3 py-1.5 rounded-full text-xs font-baloo font-bold whitespace-nowrap transition-all duration-200 ${
                        watchedMethod === m
                          ? "bg-clay-primary text-clay-on-primary shadow-clay-raised"
                          : "bg-clay-surface text-clay-text-muted hover:text-clay-text shadow-clay-pressed"
                      }`}
                    >
                      {m === "REDUCING_BALANCE"
                        ? t("debts.methods.reducingBalanceShort")
                        : m === "FIXED_ANNUITY"
                        ? t("debts.methods.fixedAnnuityShort")
                        : t("debts.methods.interestOnlyShort")}
                    </button>
                  ))}
                </div>

                {/* Summary Card */}
                <div className="rounded-clay bg-clay-bg p-4 border border-clay-highlight/40 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-clay-text-muted/10">
                    <span className="text-xs font-bold text-clay-text-muted uppercase">
                      {t("debts.modal.summary")}
                    </span>
                    <Badge type={isPayable ? "expense" : "income"}>
                      {isPayable
                        ? t("debts.modal.typePayable")
                        : t("debts.modal.typeReceivable")}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-clay-text-muted block">
                        {t("debts.modal.principal")}
                      </span>
                      <span className="font-nunito font-extrabold text-sm text-clay-text">
                        {formatCurrency(previewData.summary?.principal ?? 0, "VND")}
                      </span>
                    </div>
                    <div>
                      <span className="text-clay-text-muted block">
                        {t("debts.modal.totalInterest")}
                      </span>
                      <span className="font-nunito font-extrabold text-sm text-clay-expense">
                        {formatCurrency(previewData.summary?.totalInterest ?? 0, "VND")}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-clay-text-muted/10 flex items-center justify-between">
                    <span className="text-xs font-bold text-clay-text">
                      {t("debts.modal.totalPayment")}
                    </span>
                    <span className="font-nunito font-extrabold text-base text-clay-primary">
                      {formatCurrency(previewData.summary?.totalPayment ?? 0, "VND")}
                    </span>
                  </div>
                </div>

                {/* Amortization Schedule Table */}
                <div className="rounded-clay border border-clay-highlight/40 overflow-hidden shadow-clay-pressed bg-clay-surface">
                  <div className="max-h-60 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-clay-bg/90 text-clay-text-muted uppercase text-[10px] font-bold sticky top-0 z-10 border-b border-clay-highlight/30">
                        <tr>
                          <th className="py-2.5 px-3">{t("debts.detail.periodCol")}</th>
                          <th className="py-2.5 px-2">{t("debts.detail.dueDateCol")}</th>
                          <th className="py-2.5 px-2 text-right">{t("debts.detail.principalCol")}</th>
                          <th className="py-2.5 px-2 text-right">{t("debts.detail.interestCol")}</th>
                          <th className="py-2.5 px-2 text-right">{t("debts.detail.totalCol")}</th>
                          <th className="py-2.5 px-3 text-right">{t("debts.detail.remainingCol")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-clay-text-muted/10 font-nunito">
                        {(previewData.installments || []).map((inst) => (
                          <tr
                            key={inst.period}
                            className="hover:bg-clay-primary/5 transition-colors"
                          >
                            <td className="py-2.5 px-3 font-bold text-clay-text">
                              #{inst.period}
                            </td>
                            <td className="py-2.5 px-2 text-clay-text-muted whitespace-nowrap">
                              {formatDate(inst.dueDate)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-clay-text">
                              {formatCurrency(inst.principalDue, "VND")}
                            </td>
                            <td className="py-2.5 px-2 text-right text-clay-expense font-semibold">
                              {formatCurrency(inst.interestDue, "VND")}
                            </td>
                            <td className="py-2.5 px-2 text-right font-extrabold text-clay-primary">
                              {formatCurrency(inst.totalDue, "VND")}
                            </td>
                            <td className="py-2.5 px-3 text-right text-clay-text-muted">
                              {formatCurrency(inst.remainingPrincipal, "VND")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-clay-text-muted text-xs">
                {previewQuery.isLoading
                  ? t("debts.modal.calculating")
                  : t("debts.modal.previewEmptyPrompt")}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
