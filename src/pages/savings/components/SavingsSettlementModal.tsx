import React, { useMemo, useState } from 'react';
import { useSnackbar } from 'zmp-ui';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { BankIcon, PiggyBankIcon } from '@/components/ui/icons';
import { useEarlyWithdrawalPreview, useSettleSaving } from '@/hooks/use-savings';
import { useIdempotencyKey } from '@/hooks/use-idempotency-key';
import { useWallets } from '@/hooks/use-wallets';
import { useI18n } from '@/i18n';
import { EarlyWithdrawalCalculation, TermDeposit } from '@/types/savings';

export interface SavingsSettlementModalProps {
  isOpen: boolean;
  deposit: TermDeposit | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SavingsSettlementModal: React.FC<SavingsSettlementModalProps> = ({
  isOpen,
  deposit,
  onClose,
  onSuccess,
}) => {
  const { t, formatCurrency } = useI18n();
  const { openSnackbar } = useSnackbar();

  const [selectedWalletId, setSelectedWalletId] = useState<string>('');
  const [settlementNote, setSettlementNote] = useState<string>('');

  const walletsQuery = useWallets({
    includeArchived: false,
    type: 'STANDARD',
    sortBy: 'name',
    order: 'asc',
    page: 1,
    limit: 50,
  });

  const liquidWallets = walletsQuery.data?.data || [];
  const validReceivingWallets = liquidWallets.filter((w) => w.id !== deposit?.walletId);
  const defaultWalletId =
    deposit?.targetWalletId && deposit.targetWalletId !== deposit.walletId
      ? deposit.targetWalletId
      : validReceivingWallets[0]?.id || '';
  const effectiveWalletId = selectedWalletId || defaultWalletId;

  const todayStr = new Date().toISOString().slice(0, 10);
  const isEarly = deposit ? todayStr < deposit.maturityDate : false;

  const earlyPreviewQuery = useEarlyWithdrawalPreview(
    deposit?.id || '',
    todayStr,
    isOpen && isEarly,
  );

  const settleIdempotency = useIdempotencyKey();
  const settleMutation = useSettleSaving(deposit?.id || '', {
    getIdempotencyKey: settleIdempotency.getKey,
  });

  const rawEarlyCalc = earlyPreviewQuery.data as any;
  const apiEarlyCalc: EarlyWithdrawalCalculation | undefined = useMemo(() => {
    if (!rawEarlyCalc) return undefined;
    if (rawEarlyCalc.data && typeof rawEarlyCalc.data === 'object' && 'actualInterestReceived' in rawEarlyCalc.data) {
      return rawEarlyCalc.data;
    }
    if ('actualInterestReceived' in rawEarlyCalc) {
      return rawEarlyCalc;
    }
    return undefined;
  }, [rawEarlyCalc]);

  const fallbackEarlyCalc: EarlyWithdrawalCalculation | undefined = useMemo(() => {
    if (!deposit) return undefined;
    const principal = Number(deposit.principalAmount) || 0;
    const nonTerm = Number(deposit.nonTermRate) || 0.2;
    const sDate = new Date(deposit.startDate);
    const nowTime = new Date();
    const actualDays = Math.max(1, Math.round((nowTime.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)));
    const fullTermEst = Number(deposit.estimatedInterest) || 0;
    const actualInterestReceived = Math.round((principal * (nonTerm / 100) * actualDays) / 365);
    const interestLost = Math.max(0, fullTermEst - actualInterestReceived);
    return {
      principalAmount: deposit.principalAmount,
      startDate: deposit.startDate,
      withdrawalDate: todayStr,
      actualDays,
      nonTermRate: deposit.nonTermRate || '0.20',
      estimatedTermInterest: deposit.estimatedInterest,
      actualInterestReceived: String(actualInterestReceived),
      interestLost: String(interestLost),
      totalReceived: String(principal + actualInterestReceived),
    };
  }, [deposit, todayStr]);

  if (!deposit) return null;

  const handleConfirm = async () => {
    if (!effectiveWalletId) {
      openSnackbar({ text: t('savings.selectWalletRequired'), type: 'error' });
      return;
    }

    if (effectiveWalletId === deposit.walletId) {
      openSnackbar({
        text: t('savings.settleTargetSameAsSavings') || 'Ví nhận tiền không được trùng với sổ tiết kiệm',
        type: 'error',
      });
      return;
    }

    try {
      await settleMutation.mutateAsync({
        targetWalletId: effectiveWalletId,
        isEarlyWithdrawal: isEarly,
        notes: settlementNote || (isEarly ? 'Tất toán trước hạn' : 'Tất toán đúng hạn'),
      });

      settleIdempotency.resetKey();
      openSnackbar({ text: t('savings.settleSuccess'), type: 'success' });
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('common.error');
      openSnackbar({ text: msg, type: 'error' });
    }
  };

  const earlyCalc = apiEarlyCalc || fallbackEarlyCalc;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEarly ? t('savings.earlyWithdrawalTitle') : t('savings.settlementTitle')}
    >
      <div className="space-y-4 pt-1">
        {/* Deposit Summary Header */}
        <div className="rounded-clay-sm bg-clay-bg/80 p-3 border border-clay-highlight/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-white shadow-clay-pressed"
              style={{ backgroundColor: deposit.color || '#10B981' }}
            >
              <BankIcon size={18} />
            </div>
            <div>
              <div className="font-bold text-xs text-clay-text">{deposit.walletName}</div>
              <div className="text-[11px] text-clay-text-muted">
                {deposit.bankName} • {deposit.termMonths}T ({deposit.interestRate}%)
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-baloo font-extrabold text-sm text-clay-text">
              {formatCurrency(Number(deposit.principalAmount), 'VND')}
            </div>
            <div className="text-[10px] text-clay-text-muted">
              {t('savings.dueOn')}: {deposit.maturityDate}
            </div>
          </div>
        </div>

        {/* Early Withdrawal Penalty Warning (Circular 04/2022/TT-NHNN) */}
        {isEarly ? (
          <div className="rounded-clay-md bg-rose-500/10 p-3.5 border border-rose-500/30 flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600">
              <span>⚠️ {t('savings.earlyWarningTitle')}</span>
            </div>
            <p className="text-[11px] font-nunito text-clay-text leading-snug">
              {t('savings.earlyWarningNotice', { rate: deposit.nonTermRate || '0.2' })}
            </p>

            {/* Comparison Delta */}
            <div className="rounded-clay-sm bg-clay-surface p-2.5 border border-rose-500/20 flex flex-col gap-1.5 text-xs font-nunito">
              <div className="flex justify-between items-center text-clay-text-muted">
                <span>{t('savings.fullTermInterest')}:</span>
                <span className="font-semibold text-clay-text">
                  +{formatCurrency(Number(deposit.estimatedInterest), 'VND')}
                </span>
              </div>
              <div className="flex justify-between items-center text-rose-600">
                <span>{t('savings.actualReceivedInterest')}:</span>
                <span className="font-bold">
                  +{formatCurrency(Number(earlyCalc?.actualInterestReceived) || 0, 'VND')}
                </span>
              </div>
              <div className="flex justify-between items-center text-rose-500 pt-1 border-t border-rose-500/15 font-bold">
                <span>{t('savings.interestPenaltyLoss')}:</span>
                <span>-{formatCurrency(Number(earlyCalc?.interestLost) || 0, 'VND')}</span>
              </div>
            </div>

            {/* Total Return Amount */}
            <div className="flex justify-between items-center pt-1 font-baloo">
              <span className="text-xs font-bold text-clay-text">{t('savings.totalPayableToYou')}:</span>
              <span className="text-lg font-extrabold text-clay-primary">
                {formatCurrency(Number(earlyCalc?.totalReceived) || Number(deposit.principalAmount) || 0, 'VND')}
              </span>
            </div>
          </div>
        ) : (
          /* Normal Maturity Settlement */
          <div className="rounded-clay-md bg-clay-surface p-3.5 border border-clay-highlight/40 shadow-clay-pressed flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-clay-primary">
              <PiggyBankIcon size={16} />
              <span>{t('savings.matureFullTitle')}</span>
            </div>
            <div className="rounded-clay-sm bg-clay-bg/70 p-2.5 border border-clay-highlight/20 flex flex-col gap-1.5 text-xs font-nunito">
              <div className="flex justify-between items-center text-clay-text-muted">
                <span>{t('savings.principalAmount')}:</span>
                <span className="font-semibold text-clay-text">
                  {formatCurrency(Number(deposit.principalAmount), 'VND')}
                </span>
              </div>
              <div className="flex justify-between items-center text-clay-income font-bold">
                <span>{t('savings.maturityInterest')}:</span>
                <span>+{formatCurrency(Number(deposit.estimatedInterest), 'VND')}</span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-clay-text-muted/15 font-baloo">
                <span className="text-xs font-bold text-clay-text">{t('savings.totalReturn')}:</span>
                <span className="text-lg font-extrabold text-clay-primary">
                  {formatCurrency(
                    Number(deposit.principalAmount) + Number(deposit.estimatedInterest),
                    'VND',
                  )}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Target Destination Wallet */}
        <div>
          <label className="block text-xs font-bold text-clay-text mb-1">
            {t('savings.selectReceivingWallet')}
          </label>
          <Select
            options={validReceivingWallets.map((w) => ({
              value: w.id,
              label: `${w.name} (${formatCurrency(Number(w.balance), 'VND')})`,
            }))}
            value={effectiveWalletId}
            onChange={(e) => setSelectedWalletId(e.target.value)}
          />
        </div>

        {/* Optional Notes */}
        <Input
          label={t('common.notes')}
          placeholder={isEarly ? t('savings.earlyNotePlaceholder') : t('savings.settleNotePlaceholder')}
          value={settlementNote}
          onChange={(e) => setSettlementNote(e.target.value)}
        />

        {/* Action Buttons */}
        <div className="flex gap-2.5 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="flex-1"
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            variant={isEarly ? 'danger' : 'primary'}
            disabled={settleMutation.isPending}
            onClick={handleConfirm}
            className="flex-1 font-bold"
          >
            {isEarly ? t('savings.confirmEarlyWithdrawal') : t('savings.confirmSettlement')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
