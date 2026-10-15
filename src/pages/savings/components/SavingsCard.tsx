import React from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BankIcon, PiggyBankIcon } from '@/components/ui/icons';
import { useI18n } from '@/i18n';
import { TermDeposit } from '@/types/savings';

export interface SavingsCardProps {
  deposit: TermDeposit;
  onSettle: (deposit: TermDeposit) => void;
  onEdit: (deposit: TermDeposit) => void;
}

export const SavingsCard: React.FC<SavingsCardProps> = ({ deposit, onSettle, onEdit }) => {
  const { t, formatCurrency } = useI18n();

  const isMaturedOrSettled = deposit.status === 'SETTLED' || deposit.status === 'EARLY_WITHDRAWN';
  const isActive = deposit.status === 'ACTIVE';
  const progressPercent = Math.min(100, Math.max(0, deposit.accrued?.progressPercentage || 0));

  const getRolloverLabel = () => {
    switch (deposit.rolloverMethod) {
      case 'ROLLOVER_ALL':
        return t('savings.rollover.all');
      case 'ROLLOVER_PRINCIPAL':
        return t('savings.rollover.principal');
      case 'SETTLE_TO_WALLET':
        return t('savings.rollover.settle');
      default:
        return deposit.rolloverMethod;
    }
  };

  return (
    <Card className="group relative overflow-hidden p-4 sm:p-5 flex flex-col gap-3.5 transition-all duration-200">
      {/* Decorative background glow */}
      <div
        className="absolute -right-8 -top-8 h-28 w-28 rounded-full pointer-events-none opacity-20"
        style={{ backgroundColor: deposit.color || '#10B981' }}
      />

      {/* Header: Bank & Status */}
      <div className="relative flex items-center justify-between pb-2.5 border-b border-clay-text-muted/15">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-clay-pressed"
            style={{ backgroundColor: deposit.color || '#10B981' }}
          >
            <BankIcon size={20} />
          </div>
          <div>
            <h3 className="font-baloo font-bold text-sm text-clay-text leading-tight flex items-center gap-1.5">
              <span>{deposit.walletName}</span>
            </h3>
            <div className="flex items-center gap-1.5 text-[11px] font-nunito text-clay-text-muted">
              <span className="font-semibold text-clay-primary">{deposit.bankName}</span>
              {deposit.accountNumber && (
                <>
                  <span>•</span>
                  <span>{deposit.accountNumber}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Due soon or status badge */}
        <div className="flex flex-col items-end gap-1">
          {deposit.isDueSoon && isActive ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 border border-amber-500/30 animate-pulse">
              🔔 {t('savings.dueInDays', { days: deposit.accrued.remainingDays })}
            </span>
          ) : isActive ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-clay-income/15 text-clay-income border border-clay-income/25">
              {t('savings.status.active')}
            </span>
          ) : deposit.status === 'SETTLED' ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/15 text-slate-500 border border-slate-500/25">
              {t('savings.status.settled')}
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500 border border-rose-500/25">
              {t('savings.status.earlyWithdrawn')}
            </span>
          )}
          {deposit.rolloverCount > 0 && (
            <span className="text-[10px] text-clay-text-muted font-medium">
              {t('savings.cycle', { cycle: deposit.rolloverCount + 1 })}
            </span>
          )}
        </div>
      </div>

      {/* Main Principal Amount */}
      <div className="relative flex flex-col gap-1">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-nunito font-semibold text-clay-text-muted">
            {t('savings.principalAmount')}
          </span>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-clay-sm text-[11px] font-bold bg-clay-bg border border-clay-highlight/30 text-clay-text">
              {deposit.termMonths} {t('savings.months')}
            </span>
            <span className="px-2 py-0.5 rounded-clay-sm text-[11px] font-extrabold bg-clay-primary/10 text-clay-primary border border-clay-primary/20">
              {deposit.interestRate}%/{t('savings.year')}
            </span>
          </div>
        </div>
        <div className="font-baloo font-extrabold text-2xl text-clay-text tracking-tight">
          {formatCurrency(Number(deposit.principalAmount), 'VND')}
        </div>
      </div>

      {/* Tenor Timeline & Progress Bar */}
      <div className="relative flex flex-col gap-1.5 py-1">
        <div className="flex justify-between items-center text-[10px] font-nunito text-clay-text-muted">
          <span>{deposit.startDate}</span>
          <span className="font-bold text-clay-text">
            {isActive ? `${deposit.accrued.remainingDays} ${t('savings.daysLeft')}` : t('savings.matured')}
          </span>
          <span>{deposit.maturityDate}</span>
        </div>
        <div className="w-full h-2 rounded-full bg-clay-bg shadow-clay-pressed overflow-hidden p-0.5 border border-clay-highlight/20">
          <div
            className="h-full rounded-full transition-all duration-500 bg-clay-primary"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Financial Breakdown: Accrued today vs Maturity interest */}
      <div className="relative grid grid-cols-2 gap-2 pt-0.5">
        <div className="rounded-clay-sm bg-clay-income/10 p-2.5 border border-clay-income/20 flex flex-col justify-between">
          <div className="flex items-center gap-1 text-[10px] font-bold text-clay-income">
            <PiggyBankIcon size={14} />
            <span>{t('savings.accruedToday')}</span>
          </div>
          <span className="font-baloo font-extrabold text-sm sm:text-base text-clay-income mt-1 truncate">
            +{formatCurrency(Number(deposit.accrued?.accruedInterest || 0), 'VND')}
          </span>
        </div>

        <div className="rounded-clay-sm bg-clay-primary/10 p-2.5 border border-clay-primary/20 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-clay-primary">
            {t('savings.maturityInterest')}
          </span>
          <span className="font-baloo font-extrabold text-sm sm:text-base text-clay-primary mt-1 truncate">
            +{formatCurrency(Number(deposit.estimatedInterest), 'VND')}
          </span>
        </div>
      </div>

      {/* Rollover method & Target Wallet */}
      <div className="relative flex items-center justify-between text-[11px] font-nunito bg-clay-bg/70 px-3 py-2 rounded-clay-sm border border-clay-highlight/30">
        <span className="text-clay-text-muted">{t('savings.rolloverMethod')}:</span>
        <span className="font-semibold text-clay-text text-right truncate max-w-[60%]">
          {getRolloverLabel()}
        </span>
      </div>

      {/* Action Buttons */}
      {isActive && (
        <div className="relative flex items-center gap-2 pt-1 border-t border-clay-text-muted/10">
          <Button
            variant="ghost"
            onClick={() => onEdit(deposit)}
            className="flex-1 text-xs px-3 py-1.5"
          >
            {t('common.edit')}
          </Button>
          <Button
            variant="primary"
            onClick={() => onSettle(deposit)}
            className="flex-1 text-xs px-3 py-1.5 shadow-clay-raised"
          >
            {t('savings.settleAction')}
          </Button>
        </div>
      )}
    </Card>
  );
};
