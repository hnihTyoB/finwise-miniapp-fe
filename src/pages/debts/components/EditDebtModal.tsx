import React, { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useSnackbar } from "zmp-ui";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { AlertTriangleIcon } from "@/components/ui/icons";
import { useUpdateDebt } from "@/hooks/use-debts";
import { useWallets } from "@/hooks/use-wallets";
import { TranslationFunction, useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";
import { DebtContract } from "@/types/debt";

const createEditDebtSchema = (t: TranslationFunction) =>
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
    walletId: z.string().optional(),
    notes: z.string().max(500, t("debts.validation.notesMax")).optional(),
  });

type EditDebtFormValues = z.infer<ReturnType<typeof createEditDebtSchema>>;

export interface EditDebtModalProps {
  isOpen: boolean;
  onClose: () => void;
  debt: DebtContract;
}

export const EditDebtModal: React.FC<EditDebtModalProps> = ({
  isOpen,
  onClose,
  debt,
}) => {
  const { t, formatCurrency } = useI18n();
  const { openSnackbar } = useSnackbar();

  const updateDebtMutation = useUpdateDebt(debt.id);
  const walletsQuery = useWallets({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });

  const schema = useMemo(() => createEditDebtSchema(t), [t]);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditDebtFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: debt.name || "",
      counterparty: debt.counterparty || "",
      walletId: debt.walletId || "",
      notes: debt.notes || "",
    },
  });

  // Populate form with latest debt info when opened
  useEffect(() => {
    if (isOpen) {
      reset({
        name: debt.name || "",
        counterparty: debt.counterparty || "",
        walletId: debt.walletId || "",
        notes: debt.notes || "",
      });
    }
  }, [isOpen, debt, reset]);

  // Wallet options for select
  const walletOptions = useMemo(() => {
    const list = walletsQuery.data?.data || [];
    return [
      { value: "", label: t("debts.modal.selectWallet") },
      ...list.map((w) => ({
        value: w.id,
        label: `${w.name} (${formatCurrency(Number(w.balance || 0), "VND")})`,
      })),
    ];
  }, [walletsQuery.data?.data, t, formatCurrency]);

  const methodLabel =
    debt.method === "REDUCING_BALANCE"
      ? t("debts.methods.reducingBalance")
      : debt.method === "FIXED_ANNUITY"
      ? t("debts.methods.fixedAnnuity")
      : t("debts.methods.interestOnly");

  const onSubmit = async (data: EditDebtFormValues) => {
    try {
      await updateDebtMutation.mutateAsync({
        name: data.name.trim(),
        counterparty: data.counterparty.trim(),
        walletId: data.walletId || null,
        notes: data.notes?.trim() || null,
      });

      openSnackbar({
        text: t("debts.detail.editSuccess"),
        type: "success",
      });

      onClose();
    } catch (err: unknown) {
      const msg = getErrorMessage(err, t("debts.detail.editFailed"));
      openSnackbar({
        text: msg,
        type: "error",
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("debts.detail.editTitle")}
      footer={
        <div className="flex w-full items-center justify-end gap-2 pt-2 border-t border-clay-text-muted/10">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={updateDebtMutation.isPending}
            className="text-xs sm:text-sm"
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            variant="primary"
            shape="pill"
            onClick={handleSubmit(onSubmit)}
            disabled={updateDebtMutation.isPending}
            className="text-xs sm:text-sm px-5"
          >
            {updateDebtMutation.isPending
              ? t("debts.detail.saving")
              : t("debts.detail.saveChanges")}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {/* Notice of Fixed Financial Invariants */}
        <div className="flex items-start gap-2.5 rounded-clay bg-clay-primary/10 border border-clay-primary/20 p-3 text-xs text-clay-text leading-relaxed">
          <AlertTriangleIcon
            size={18}
            className="text-clay-primary shrink-0 mt-0.5"
          />
          <p className="clay-caption text-clay-text font-medium">
            {t("debts.detail.editNotice")}
          </p>
        </div>

        {/* Read-only Financial Invariants Banner */}
        <div className="grid grid-cols-2 gap-2 bg-clay-bg/75 p-3 rounded-clay border border-clay-highlight/30 text-xs font-nunito">
          <div>
            <span className="text-[10px] uppercase font-bold text-clay-text-muted block">
              {t("debts.card.original")}
            </span>
            <span className="font-extrabold text-clay-text">
              {formatCurrency(Number(debt.principal || 0), "VND")}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-clay-text-muted block">
              {t("debts.card.interestRate")}
            </span>
            <span className="font-extrabold text-clay-text">
              {t("debts.card.ratePerYear", { rate: Number(debt.annualInterestRate) })}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-clay-text-muted block">
              {t("debts.card.term")}
            </span>
            <span className="font-bold text-clay-text">
              {debt.termMonths} {t("debts.card.months")}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-clay-text-muted block">
              {t("debts.detail.method")}
            </span>
            <span className="font-bold text-clay-text truncate block" title={methodLabel}>
              {methodLabel}
            </span>
          </div>
        </div>

        {/* Editable Fields */}
        <div className="flex flex-col gap-3.5">
          {/* Name */}
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <Input
                label={t("debts.modal.name")}
                placeholder={t("debts.modal.namePlaceholder")}
                value={field.value}
                onChange={field.onChange}
                error={errors.name?.message}
              />
            )}
          />

          {/* Counterparty */}
          <Controller
            name="counterparty"
            control={control}
            render={({ field }) => (
              <Input
                label={t("debts.modal.counterparty")}
                placeholder={t("debts.modal.counterpartyPlaceholder")}
                value={field.value}
                onChange={field.onChange}
                error={errors.counterparty?.message}
              />
            )}
          />

          {/* Wallet Selection */}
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
              <Input
                label={t("debts.modal.notes")}
                placeholder={t("debts.modal.notesPlaceholder")}
                value={field.value || ""}
                onChange={field.onChange}
                error={errors.notes?.message}
              />
            )}
          />
        </div>
      </form>
    </Modal>
  );
};
