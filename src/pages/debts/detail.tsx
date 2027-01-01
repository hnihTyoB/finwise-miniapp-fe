import React, { useState } from "react";
import { Header, Page, useNavigate, useParams, useSnackbar } from "zmp-ui";
import {
  useArchiveDebt,
  useDebt,
  usePayInstallment,
  useSettleEarly,
} from "@/hooks/use-debts";
import { useWallets } from "@/hooks/use-wallets";
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";
import { useI18n } from "@/i18n";
import { todayInBusinessTime } from "@/lib/business-time";
import { formatAmountInput, parseAmountInput } from "@/lib/money-input";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import {
  CalendarIcon,
  EditIcon,
  HandshakeIcon,
  IconGradients,
  TrashIcon,
  WalletIcon,
  ZapIcon,
} from "@/components/ui/icons";
import { EditDebtModal } from "./components/EditDebtModal";
import {
  DebtScheduleItem,
  DebtScheduleStatus,
  DebtStatus,
} from "@/types/debt";
import { getErrorMessage } from "@/lib/error-message";
import { PERMISSIONS } from "@/common/constants";
import { PermissionGate } from "@/components/shared/PermissionGate";

const DebtDetailPage: React.FC = () => {
  const params = useParams<{ id: string }>();
  const debtId = params.id || "";
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t, formatCurrency, formatDate, locale } = useI18n();

  // Queries & Mutations
  const debtQuery = useDebt(debtId);
  const walletsQuery = useWallets({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });
  const payIdempotency = useIdempotencyKey();
  const settleIdempotency = useIdempotencyKey();
  const payInstallmentMutation = usePayInstallment(debtId, { getIdempotencyKey: payIdempotency.getKey });
  const settleEarlyMutation = useSettleEarly(debtId, { getIdempotencyKey: settleIdempotency.getKey });
  const archiveMutation = useArchiveDebt();

  const debt = debtQuery.data?.data;

  // Pay Installment Modal State
  const [payingPeriod, setPayingPeriod] = useState<number | null>(null);
  const [payWalletId, setPayWalletId] = useState<string>("");
  const [payDate, setPayDate] = useState<string>(todayInBusinessTime());
  const [payNotes, setPayNotes] = useState("");

  // Settle Early Modal State
  const [isSettleEarlyOpen, setIsSettleEarlyOpen] = useState(false);
  const [settleWalletId, setSettleWalletId] = useState<string>("");
  const [settleDate, setSettleDate] = useState<string>(todayInBusinessTime());
  const [penaltyFeeRaw, setPenaltyFeeRaw] = useState<string>("0");

  // Archive Confirm State
  const [isArchiveConfirmOpen, setIsArchiveConfirmOpen] = useState(false);

  // Edit Debt Modal State
  const [isEditOpen, setIsEditOpen] = useState(false);

  if (debtQuery.isLoading) {
    return (
      <Page className="page flex flex-col justify-start">
        <Header
          title={t("debts.detail.header")}
          showBackIcon={true}
          onBackClick={() => navigate("/debts")}
        />
        <div className="mx-auto mt-4 w-full max-w-lg space-y-4 animate-pulse">
          <div className="h-44 bg-clay-surface rounded-clay-lg border border-clay-highlight/40" />
          <div className="h-64 bg-clay-surface rounded-clay-lg border border-clay-highlight/40" />
        </div>
      </Page>
    );
  }

  if (debtQuery.isError || !debt) {
    return (
      <Page className="page flex flex-col justify-start">
        <Header
          title={t("debts.detail.header")}
          showBackIcon={true}
          onBackClick={() => navigate("/debts")}
        />
        <main className="mx-auto mt-6 w-full max-w-lg">
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 text-clay-expense shadow-clay-pressed text-2xl font-bold">
              !
            </div>
            <div>
              <h2 className="clay-title-h3">{t("common.error")}</h2>
              <p className="clay-caption mt-1">{t("debts.detail.notFound")}</p>
            </div>
            <Button variant="secondary" onClick={() => navigate("/debts")}>
              {t("common.backToHome")}
            </Button>
          </Card>
        </main>
      </Page>
    );
  }

  const isPayable = debt.type === "DEBT_PAYABLE";
  const remaining = Number(debt.remainingPrincipal || 0);
  const principal = Number(debt.principal || 0);

  // Wallet options for dropdown
  const walletOptions = [
    { value: "", label: t("debts.modal.selectWallet") },
    ...(walletsQuery.data?.data || []).map((w) => ({
      value: w.id,
      label: `${w.name} (${Number(w.balance).toLocaleString("vi-VN")} ${w.currency})`,
    })),
  ];

  // Status mapping
  const statusBadgeType: Record<DebtStatus, BadgeType> = {
    DRAFT: "info",
    ACTIVE: "primary",
    OVERDUE: "warning",
    COMPLETED: "income",
    DEFAULTED: "expense",
    CANCELLED: "expense",
    SETTLED_EARLY: "income",
  };

  const statusKeyMap: Record<DebtStatus, string> = {
    DRAFT: "draft",
    ACTIVE: "active",
    OVERDUE: "overdue",
    COMPLETED: "completed",
    DEFAULTED: "defaulted",
    CANCELLED: "cancelled",
    SETTLED_EARLY: "settledEarly",
  };

  const scheduleBadgeType: Record<DebtScheduleStatus, BadgeType> = {
    SCHEDULED: "info",
    UPCOMING: "warning",
    PAID: "income",
    OVERDUE: "expense",
    WAIVED: "info",
  };

  const scheduleStatusLabel: Record<DebtScheduleStatus, string> = {
    SCHEDULED: t("debts.scheduleStatus.scheduled"),
    UPCOMING: t("debts.scheduleStatus.upcoming"),
    PAID: t("debts.scheduleStatus.paid"),
    OVERDUE: t("debts.scheduleStatus.overdue"),
    WAIVED: t("debts.scheduleStatus.waived"),
  };

  // Method label
  const methodLabel =
    debt.method === "REDUCING_BALANCE"
      ? t("debts.methods.reducingBalance")
      : debt.method === "FIXED_ANNUITY"
      ? t("debts.methods.fixedAnnuity")
      : t("debts.methods.interestOnly");

  // Handle Pay Installment
  const handleOpenPayModal = (item: DebtScheduleItem) => {
    payIdempotency.resetKey();
    setPayingPeriod(item.period);
    setPayWalletId(debt.walletId || "");
    setPayDate(todayInBusinessTime());
    setPayNotes("");
  };

  const handleConfirmPay = async () => {
    if (payingPeriod === null) return;
    try {
      await payInstallmentMutation.mutateAsync({
        period: payingPeriod,
        input: {
          walletId: payWalletId || undefined,
          paidDate: payDate || undefined,
          notes: payNotes.trim() || undefined,
        },
      });

      payIdempotency.resetKey();
      openSnackbar({
        text: t("debts.detail.paySuccess"),
        type: "success",
      });
      setPayingPeriod(null);
    } catch (err: unknown) {
      const msg = getErrorMessage(err, t("debts.detail.payFailed"));
      openSnackbar({
        text: msg,
        type: "error",
      });
    }
  };

  // Handle Early Settlement
  const handleConfirmSettleEarly = async () => {
    try {
      await settleEarlyMutation.mutateAsync({
        walletId: settleWalletId || undefined,
        paidDate: settleDate || undefined,
        penaltyFee: Number(penaltyFeeRaw) || 0,
      });

      settleIdempotency.resetKey();
      openSnackbar({
        text: t("debts.detail.settleEarlySuccess"),
        type: "success",
      });
      setIsSettleEarlyOpen(false);
    } catch (err: unknown) {
      const msg = getErrorMessage(err, t("debts.detail.settleEarlyFailed"));
      openSnackbar({
        text: msg,
        type: "error",
      });
    }
  };

  // Handle Archive
  const handleConfirmArchive = async () => {
    try {
      await archiveMutation.mutateAsync(debtId);
      openSnackbar({
        text: t("debts.detail.archiveSuccess"),
        type: "success",
      });
      navigate("/debts");
    } catch (err: unknown) {
      const msg = getErrorMessage(err, t("debts.detail.archiveFailed"));
      openSnackbar({
        text: msg,
        type: "error",
      });
    }
  };

  const selectedItemForPay = debt.scheduleItems?.find(
    (i) => i.period === payingPeriod,
  );
  const numericPenaltyFee = Number(penaltyFeeRaw) || 0;

  return (
    <Page className="page flex flex-col justify-start overflow-y-auto">
      <Header
        title={debt.name}
        showBackIcon={true}
        onBackClick={() => navigate("/debts")}
      />
      <IconGradients />

      <main className="mx-auto mt-2 flex w-full max-w-lg flex-col gap-5 pb-12">
        {/* Main Contract Card */}
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-clay-text-muted">
                <HandshakeIcon size={14} className="shrink-0" />
                <span className="font-semibold text-clay-text">{debt.counterparty}</span>
              </div>
              <h1 className="clay-title-h2 mt-0.5">{debt.name}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Badge type={statusBadgeType[debt.status] || "primary"}>
                {t(`debts.status.${statusKeyMap[debt.status] || "active"}`)}
              </Badge>
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                className="w-8 h-8 rounded-full bg-clay-surface shadow-clay-raised hover:shadow-clay-pressed flex items-center justify-center text-clay-text-muted hover:text-clay-primary transition-all duration-200"
                title={t("debts.detail.editBtn")}
                aria-label={t("debts.detail.editBtn")}
              >
                <EditIcon size={15} />
              </button>
            </div>
          </div>

          {/* Key Figures Banner */}
          <div className="rounded-clay bg-clay-bg/80 p-3.5 border border-clay-highlight/40 flex flex-col gap-3">
            <div className="flex justify-between items-end">
              <div>
                <span className="text-[11px] font-bold text-clay-text-muted block">
                  {t("debts.detail.remainingPrincipal")}
                </span>
                <span
                  className={`font-nunito font-extrabold text-xl sm:text-2xl ${
                    isPayable ? "text-clay-expense" : "text-clay-income"
                  }`}
                >
                  {formatCurrency(remaining, "VND")}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold text-clay-text-muted block">
                  {t("debts.card.original")}
                </span>
                <span className="font-nunito font-bold text-sm text-clay-text">
                  {formatCurrency(principal, "VND")}
                </span>
              </div>
            </div>

            {/* Progress */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-clay-text-muted">
                  {t("debts.detail.progressTitle")} (
                  {t("debts.detail.periodsCount", {
                    paid: debt.metrics?.paidInstallments || 0,
                    total: debt.metrics?.totalInstallments || 0,
                  })}
                  )
                </span>
                <span className="font-nunito font-bold text-clay-primary">
                  {debt.metrics?.progressPercent || 0}%
                </span>
              </div>
              <ProgressBar
                value={debt.metrics?.progressPercent || 0}
                type={isPayable ? "primary" : "income"}
                height="h-2.5"
              />
            </div>
          </div>

          {/* Contract Metadata */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-clay-sm bg-clay-bg/50 p-2.5 border border-clay-highlight/30">
              <span className="text-clay-text-muted block text-[10px] uppercase font-bold">
                {t("debts.detail.method")}
              </span>
              <span className="font-semibold text-clay-text mt-0.5 block truncate">
                {methodLabel}
              </span>
            </div>
            <div className="rounded-clay-sm bg-clay-bg/50 p-2.5 border border-clay-highlight/30">
              <span className="text-clay-text-muted block text-[10px] uppercase font-bold">
                {t("debts.card.interestRate")} & {t("debts.card.term")}
              </span>
              <span className="font-semibold text-clay-text mt-0.5 block font-nunito">
                {t("debts.card.ratePerYear", { rate: Number(debt.annualInterestRate) })} • {debt.termMonths} {t("debts.card.months")}
              </span>
            </div>
          </div>

          {/* Paid Figures Breakdown */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-clay-text-muted/10 text-xs">
            <div>
              <span className="text-clay-text-muted block text-[11px]">
                {t("debts.detail.paidPrincipal")}
              </span>
              <span className="font-nunito font-bold text-clay-income text-sm">
                {formatCurrency(debt.metrics?.totalPaidPrincipal || 0, "VND")}
              </span>
            </div>
            <div>
              <span className="text-clay-text-muted block text-[11px]">
                {t("debts.detail.paidInterest")}
              </span>
              <span className="font-nunito font-bold text-clay-expense text-sm">
                {formatCurrency(debt.metrics?.totalPaidInterest || 0, "VND")}
              </span>
            </div>
          </div>

          {/* Linked Wallet Info */}
          {debt.wallet && (
            <div className="flex items-center gap-2 pt-1 border-t border-clay-text-muted/10 text-xs text-clay-text-muted">
              <WalletIcon size={16} />
              <span>
                {t("debts.detail.linkedWallet")}{" "}
                <strong className="text-clay-text">{debt.wallet.name}</strong>
              </span>
            </div>
          )}

          {/* Action Buttons: Edit, Settle Early, Archive */}
          <div className="pt-2 flex items-center gap-2">
            <PermissionGate permission={PERMISSIONS.DEBT_UPDATE}>
              <Button
                variant="secondary"
                shape="pill"
                onClick={() => setIsEditOpen(true)}
                className="py-2 px-3.5 text-xs sm:text-sm bg-clay-surface text-clay-text gap-1.5 shadow-clay-raised"
              >
                <EditIcon size={15} /> {t("debts.detail.editBtn")}
              </Button>
            </PermissionGate>
            {debt.status === "ACTIVE" && (
              <PermissionGate permission={PERMISSIONS.DEBT_SETTLE}>
                <Button
                  variant="secondary"
                  shape="pill"
                  onClick={() => {
                    setSettleWalletId(debt.walletId || "");
                    setPenaltyFeeRaw("0");
                    setIsSettleEarlyOpen(true);
                  }}
                  className="flex-1 py-2 text-xs sm:text-sm bg-clay-primary/10 text-clay-primary border-clay-primary/20 gap-1.5"
                >
                  <ZapIcon size={16} /> {t("debts.detail.settleEarlyBtn")}
                </Button>
              </PermissionGate>
            )}
            <PermissionGate permission={PERMISSIONS.DEBT_DELETE}>
              <Button
                variant="ghost"
                shape="pill"
                onClick={() => setIsArchiveConfirmOpen(true)}
                className="px-3 py-2 text-clay-text-muted hover:text-clay-expense text-xs sm:text-sm gap-1.5"
                title={t("debts.detail.archive")}
              >
                <TrashIcon size={16} /> {t("common.delete")}
              </Button>
            </PermissionGate>
          </div>
        </Card>

        {/* Amortization Schedule Section */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="clay-title-h3 flex items-center gap-2">
              <CalendarIcon size={18} className="text-clay-primary" />
              <span>{t("debts.detail.scheduleTitle")}</span>
            </h2>
            <span className="text-xs text-clay-text-muted font-nunito font-semibold">
              {t("debts.detail.totalPeriods", { count: debt.scheduleItems?.length || 0 })}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {(debt.scheduleItems || []).map((item) => {
              const isPaid = item.status === "PAID";
              const isWaived = item.status === "WAIVED";
              const canPay = !isPaid && !isWaived && debt.status === "ACTIVE";

              return (
                <Card
                  key={item.id}
                  className={`p-3.5 flex flex-col gap-2.5 border transition-all duration-200 ${
                    item.status === "OVERDUE"
                      ? "border-clay-expense/50 bg-clay-expense/5"
                      : item.status === "UPCOMING"
                      ? "border-clay-warning/50 bg-clay-warning/5"
                      : item.status === "PAID"
                      ? "border-clay-income/30 bg-clay-surface"
                      : "border-clay-highlight/50"
                  }`}
                >
                  {/* Period Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-clay-bg text-clay-text font-bold text-xs flex items-center justify-center shadow-clay-pressed font-baloo">
                        {item.period}
                      </span>
                      <span className="text-xs font-semibold text-clay-text font-nunito">
                        {formatDate(item.dueDate)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge type={scheduleBadgeType[item.status] || "info"}>
                        {scheduleStatusLabel[item.status]}
                      </Badge>
                      {canPay && (
                        <PermissionGate permission={PERMISSIONS.DEBT_SETTLE}>
                          <Button
                            variant="primary"
                            shape="pill"
                            onClick={() => handleOpenPayModal(item)}
                            className="!px-3 !py-1 text-xs font-baloo"
                          >
                            {t("debts.detail.payNow")}
                          </Button>
                        </PermissionGate>
                      )}
                    </div>
                  </div>

                  {/* Period Financial Details */}
                  <div className="grid grid-cols-3 gap-1 pt-1.5 border-t border-clay-text-muted/10 text-xs font-nunito">
                    <div>
                      <span className="text-[10px] text-clay-text-muted block">
                        {t("debts.detail.principalCol")}
                      </span>
                      <span className="font-bold text-clay-text">
                        {formatCurrency(Number(item.principalDue), "VND")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-clay-text-muted block">
                        {t("debts.detail.interestCol")}
                      </span>
                      <span className="font-bold text-clay-expense">
                        {formatCurrency(Number(item.interestDue), "VND")}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-clay-text-muted block">
                        {t("debts.detail.totalCol")}
                      </span>
                      <span className="font-extrabold text-clay-primary">
                        {formatCurrency(Number(item.totalDue), "VND")}
                      </span>
                    </div>
                  </div>

                  {/* Remaining Principal after Period */}
                  <div className="flex justify-between items-center text-[10px] text-clay-text-muted pt-1 border-t border-clay-text-muted/10 font-nunito">
                    <span>{t("debts.detail.remainingAfterPeriod")}</span>
                    <span className="font-semibold text-clay-text">
                      {formatCurrency(Number(item.remainingPrincipal), "VND")}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </main>

      {/* Pay Installment Modal */}
      {selectedItemForPay && (
        <Modal
          isOpen={payingPeriod !== null}
          onClose={() => setPayingPeriod(null)}
          title={t("debts.detail.payModalTitle", { period: selectedItemForPay.period })}
          footer={
            <div className="flex w-full items-center justify-end gap-2 pt-2 border-t border-clay-text-muted/10">
              <Button
                variant="secondary"
                onClick={() => setPayingPeriod(null)}
                disabled={payInstallmentMutation.isPending}
              >
                {t("common.cancel")}
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmPay}
                disabled={payInstallmentMutation.isPending}
              >
                {payInstallmentMutation.isPending
                  ? t("debts.detail.paying")
                  : t("debts.detail.payInstallmentBtn")}
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-3.5">
            {/* Amount Summary */}
            <div className="rounded-clay bg-clay-bg p-3.5 border border-clay-highlight/40 flex flex-col gap-1.5 font-nunito">
              <div className="flex justify-between text-xs text-clay-text-muted">
                <span>{t("debts.detail.principalDue")}</span>
                <span className="font-bold text-clay-text">
                  {formatCurrency(Number(selectedItemForPay.principalDue), "VND")}
                </span>
              </div>
              <div className="flex justify-between text-xs text-clay-text-muted">
                <span>{t("debts.detail.interestDue")}</span>
                <span className="font-bold text-clay-expense">
                  {formatCurrency(Number(selectedItemForPay.interestDue), "VND")}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-clay-text-muted/10">
                <span className="text-clay-text">{t("debts.detail.totalDue")}</span>
                <span className="text-clay-primary font-extrabold text-base">
                  {formatCurrency(Number(selectedItemForPay.totalDue), "VND")}
                </span>
              </div>
            </div>

            {/* Wallet Selection */}
            <Select
              label={t("debts.modal.wallet")}
              value={payWalletId}
              onChange={(e) => setPayWalletId(e.target.value)}
              options={walletOptions}
            />

            {/* Localized Payment Date */}
            <LocalizedDateInput
              label={t("debts.detail.paymentDate")}
              type="date"
              showDayStepper
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
            />

            {/* Notes */}
            <Input
              label={t("debts.modal.notes")}
              placeholder={t("debts.detail.paymentNotesPlaceholder")}
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
            />
          </div>
        </Modal>
      )}

      {/* Settle Early Modal */}
      <Modal
        isOpen={isSettleEarlyOpen}
        onClose={() => setIsSettleEarlyOpen(false)}
        title={t("debts.detail.settleEarlyTitle")}
        footer={
          <div className="flex w-full items-center justify-end gap-2 pt-2 border-t border-clay-text-muted/10">
            <Button
              variant="secondary"
              onClick={() => setIsSettleEarlyOpen(false)}
              disabled={settleEarlyMutation.isPending}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmSettleEarly}
              disabled={settleEarlyMutation.isPending}
            >
              {settleEarlyMutation.isPending
                ? t("debts.detail.paying")
                : t("debts.detail.confirmSettleEarly")}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3.5">
          <p className="text-xs text-clay-text-muted leading-relaxed font-nunito">
            {t("debts.detail.settleEarlyDesc")}
          </p>

          <div className="rounded-clay bg-clay-bg p-3.5 border border-clay-highlight/40 flex flex-col gap-1.5 font-nunito">
            <div className="flex justify-between text-xs text-clay-text-muted">
              <span>{t("debts.detail.settlePrincipal")}</span>
              <span className="font-bold text-clay-text">
                {formatCurrency(remaining, "VND")}
              </span>
            </div>
            <div className="flex justify-between text-xs text-clay-text-muted">
              <span>{t("debts.detail.settlePenaltyFee")}</span>
              <span className="font-bold text-clay-expense">
                {formatCurrency(numericPenaltyFee, "VND")}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-clay-text-muted/10">
              <span className="text-clay-text">{t("debts.detail.settleTotal")}</span>
              <span className="font-extrabold text-clay-primary text-base">
                {formatCurrency(remaining + numericPenaltyFee, "VND")}
              </span>
            </div>
          </div>

          <Select
            label={t("debts.modal.wallet")}
            value={settleWalletId}
            onChange={(e) => setSettleWalletId(e.target.value)}
            options={walletOptions}
          />

          <Input
            label={t("debts.detail.penaltyFee")}
            placeholder="0"
            value={formatAmountInput(penaltyFeeRaw, locale, "VND")}
            onChange={(e) => {
              const raw = parseAmountInput(e.target.value, locale, "VND");
              setPenaltyFeeRaw(raw);
            }}
            endAdornment={
              <span className="text-xs font-bold text-clay-text-muted">VNĐ</span>
            }
          />

          <LocalizedDateInput
            label={t("debts.detail.settleDate")}
            type="date"
            showDayStepper
            value={settleDate}
            onChange={(e) => setSettleDate(e.target.value)}
          />
        </div>
      </Modal>

      {/* Archive Confirm Modal */}
      <Modal
        isOpen={isArchiveConfirmOpen}
        onClose={() => setIsArchiveConfirmOpen(false)}
        title={t("debts.detail.archiveTitle")}
        footer={
          <div className="flex w-full items-center justify-end gap-2 pt-2 border-t border-clay-text-muted/10">
            <Button
              variant="secondary"
              onClick={() => setIsArchiveConfirmOpen(false)}
              disabled={archiveMutation.isPending}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmArchive}
              disabled={archiveMutation.isPending}
            >
              {t("common.delete")}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-clay-text font-nunito">
          {t("debts.detail.confirmArchive")}
        </p>
      </Modal>

      {/* Edit Debt Modal */}
      <EditDebtModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        debt={debt}
      />
    </Page>
  );
};

export default DebtDetailPage;
