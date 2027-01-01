import React, { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSnackbar } from 'zmp-ui';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { LocalizedDateInput } from '@/components/shared/LocalizedDateInput';
import { CalculatorButton, CalculatorModal } from '@/components/ui/CalculatorModal';
import { BankIcon, PiggyBankIcon } from '@/components/ui/icons';
import { useCreateSaving, useSavingsPreview, useUpdateSaving } from '@/hooks/use-savings';
import { useIdempotencyKey } from '@/hooks/use-idempotency-key';
import { useWallets } from '@/hooks/use-wallets';
import { TranslationFunction, useI18n } from '@/i18n';
import { formatMoneyInput, parseMoneyInput } from '@/lib/money-input';
import { SavingsCalculationPreview, TermDeposit, TermDepositRolloverMethod } from '@/types/savings';

export const BANK_PRESETS = [
  { name: 'Khác', color: '#6B7280' },
  { name: 'Vietcombank', color: '#0F766E' },
  { name: 'Techcombank', color: '#DC2626' },
  { name: 'MBBank', color: '#2563EB' },
  { name: 'BIDV', color: '#047857' },
  { name: 'VietinBank', color: '#0284C7' },
  { name: 'ACB', color: '#1D4ED8' },
  { name: 'VPBank', color: '#059669' },
  { name: 'TPBank', color: '#9333EA' },
  { name: 'HDBank', color: '#D97706' },
  { name: 'Sacombank', color: '#0369A1' },
  { name: 'VIB', color: '#EA580C' },
  { name: 'SHB', color: '#C2410C' },
  { name: 'MSB', color: '#B91C1C' },
  { name: 'SeABank', color: '#BE123C' },
  { name: 'OCB', color: '#047857' },
  { name: 'LPBank', color: '#CA8A04' },
];

export const TENOR_PRESETS = [
  { months: 1, rate: '3.2' },
  { months: 3, rate: '3.5' },
  { months: 6, rate: '4.8' },
  { months: 12, rate: '5.5' },
  { months: 24, rate: '5.8' },
];

const createSavingsFormSchema = (t: TranslationFunction) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, t('validation.savingsNameRequired'))
      .max(50, t('validation.savingsNameMax')),
    bankName: z
      .string()
      .trim()
      .min(1, t('validation.savingsBankRequired'))
      .max(50, t('validation.savingsBankMax')),
    accountNumber: z.string().trim().max(30, t('validation.savingsAccountMax')).optional(),
    principalAmount: z
      .string()
      .trim()
      .min(1, t('validation.savingsAmountRequired'))
      .refine(
        (v) => Number(v) > 0,
        t('validation.savingsAmountInvalid'),
      ),
    interestRate: z
      .string()
      .trim()
      .min(1, t('validation.savingsRateRequired'))
      .refine(
        (v) => Number(v) > 0 && Number(v) <= 100,
        t('validation.savingsRateInvalid'),
      ),
    termMonths: z
      .number()
      .int()
      .min(1, t('validation.savingsTermMin'))
      .max(120, t('validation.savingsTermMax')),
    startDate: z
      .string()
      .min(1, t('validation.savingsDateRequired')),
    rolloverMethod: z.enum(['ROLLOVER_ALL', 'ROLLOVER_PRINCIPAL', 'SETTLE_TO_WALLET']),
    sourceWalletId: z.string().optional(),
    targetWalletId: z.string().optional(),
    notes: z.string().max(200, t('validation.savingsNotesMax')).optional(),
    color: z.string().optional(),
  }).refine(
    (data) => {
      if (
        (data.rolloverMethod === 'ROLLOVER_PRINCIPAL' || data.rolloverMethod === 'SETTLE_TO_WALLET') &&
        !data.targetWalletId
      ) {
        return false;
      }
      return true;
    },
    {
      message: t('savings.selectWalletRequired') || 'Vui lòng chọn ví nhận tiền',
      path: ['targetWalletId'],
    },
  );

type SavingsFormValues = z.infer<ReturnType<typeof createSavingsFormSchema>>;

export interface SavingsFormModalProps {
  isOpen: boolean;
  deposit?: TermDeposit;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SavingsFormModal: React.FC<SavingsFormModalProps> = ({
  isOpen,
  deposit,
  onClose,
  onSuccess,
}) => {
  const { intlLocale, t, formatCurrency } = useI18n();
  const { openSnackbar } = useSnackbar();
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [fundingMode, setFundingMode] = useState<'TRANSFER' | 'INITIAL'>(
    deposit ? 'INITIAL' : 'TRANSFER',
  );
  const [selectedBankKey, setSelectedBankKey] = useState<string>('Vietcombank');
  const [customBankName, setCustomBankName] = useState<string>('');

  const formId = deposit ? `edit-savings-deposit-${deposit.id}` : 'create-savings-deposit';

  const schema = useMemo(() => createSavingsFormSchema(t), [t]);

  const formatDefaultDepositName = (bankName: string, months: number | string) => {
    const bankLabel = bankName.trim() || t('savings.bankPresetOther') || 'Ngân hàng';
    return (
      t('savings.defaultDepositName', {
        bank: bankLabel,
        term: String(months),
      }) || `Sổ Tiết Kiệm ${bankLabel} ${months}T`
    );
  };

  // Lấy danh sách ví thanh toán khả dụng để trích tiền hoặc nhận tiền tất toán
  const walletsQuery = useWallets({
    includeArchived: false,
    type: 'STANDARD',
    sortBy: 'name',
    order: 'asc',
    page: 1,
    limit: 50,
  });

  const liquidWallets = walletsQuery.data?.data || [];

  const defaultStartDate = useMemo(() => {
    const now = new Date();
    return now.toISOString().slice(0, 10);
  }, []);

  const createSavingIdempotency = useIdempotencyKey();
  const createMutation = useCreateSaving({ getIdempotencyKey: createSavingIdempotency.getKey });
  const updateMutation = useUpdateSaving(deposit?.id || '');

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<SavingsFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      bankName: 'Vietcombank',
      accountNumber: '',
      principalAmount: '50000000',
      interestRate: '4.8',
      termMonths: 6,
      startDate: defaultStartDate,
      rolloverMethod: 'ROLLOVER_ALL',
      sourceWalletId: '',
      targetWalletId: '',
      notes: '',
      color: '#0F766E',
    },
  });

  // Khi ngôn ngữ thay đổi (t thay đổi), nếu form đang có lỗi thì kích hoạt lại validation để dịch ngay lập tức
  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      trigger();
    }
  }, [t, trigger]);

  const watchedPrincipal = watch('principalAmount');
  const watchedRate = watch('interestRate');
  const watchedMonths = watch('termMonths');
  const watchedStartDate = watch('startDate');
  const watchedBank = watch('bankName');
  const watchedRollover = watch('rolloverMethod');
  const watchedColor = watch('color');

  // Khởi tạo hoặc đặt lại giá trị form khi mở modal hoặc thay đổi deposit
  useEffect(() => {
    if (!isOpen) return;

    if (deposit) {
      const isPreset = BANK_PRESETS.some((b) => b.name === deposit.bankName);
      if (isPreset) {
        setSelectedBankKey(deposit.bankName);
        setCustomBankName('');
      } else {
        setSelectedBankKey('Khác');
        setCustomBankName(deposit.bankName || '');
      }

      reset({
        name: deposit.walletName,
        bankName: deposit.bankName,
        accountNumber: deposit.accountNumber || '',
        principalAmount: deposit.principalAmount,
        interestRate: deposit.interestRate,
        termMonths: deposit.termMonths,
        startDate: deposit.startDate,
        rolloverMethod: deposit.rolloverMethod,
        targetWalletId: deposit.targetWalletId || '',
        notes: deposit.notes || '',
        color: deposit.color || '#0F766E',
      });
      setFundingMode('INITIAL');
    } else {
      setSelectedBankKey('Vietcombank');
      setCustomBankName('');

      const defaultWallet = liquidWallets[0]?.id || '';
      reset({
        name: formatDefaultDepositName('Vietcombank', 6),
        bankName: 'Vietcombank',
        accountNumber: '',
        principalAmount: '50000000',
        interestRate: '4.8',
        termMonths: 6,
        startDate: defaultStartDate,
        rolloverMethod: 'ROLLOVER_ALL',
        sourceWalletId: defaultWallet,
        targetWalletId: defaultWallet,
        notes: '',
        color: '#0F766E',
      });
      setFundingMode('TRANSFER');
    }
  }, [deposit, isOpen, defaultStartDate, reset]);

  // Hook tính toán preview trực tiếp theo Thông tư 14/2017/TT-NHNN
  const previewQuery = useSavingsPreview(
    {
      principalAmount: watchedPrincipal || '0',
      interestRate: watchedRate || '0',
      termMonths: Number(watchedMonths) || 1,
      startDate: watchedStartDate || defaultStartDate,
    },
    isOpen,
  );

  const rawPreview = previewQuery.data as any;
  const apiPreview: SavingsCalculationPreview | undefined = useMemo(() => {
    if (!rawPreview) return undefined;
    if (rawPreview.data && typeof rawPreview.data === 'object' && 'estimatedInterest' in rawPreview.data) {
      return rawPreview.data;
    }
    if ('estimatedInterest' in rawPreview) {
      return rawPreview;
    }
    return undefined;
  }, [rawPreview]);

  // Client-side instant calculation fallback (Thông tư 14/2017/TT-NHNN)
  const fallbackPreview: SavingsCalculationPreview = useMemo(() => {
    const principal = Number(watchedPrincipal) || 0;
    const rate = Number(watchedRate) || 0;
    const months = Number(watchedMonths) || 1;
    const start = watchedStartDate ? new Date(watchedStartDate) : new Date();
    const maturity = new Date(start);
    maturity.setMonth(maturity.getMonth() + months);
    const actualDays = Math.max(1, Math.round((maturity.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    const estimatedInterest = Math.round((principal * (rate / 100) * actualDays) / 365);
    return {
      principalAmount: String(principal),
      interestRate: String(rate),
      termMonths: months,
      startDate: watchedStartDate || defaultStartDate,
      maturityDate: maturity.toISOString().slice(0, 10),
      actualDays,
      estimatedInterest: String(estimatedInterest),
      totalAtMaturity: String(principal + estimatedInterest),
    };
  }, [watchedPrincipal, watchedRate, watchedMonths, watchedStartDate, defaultStartDate]);

  const preview = apiPreview || fallbackPreview;

  const handleBankDropdownChange = (selectedKey: string) => {
    setSelectedBankKey(selectedKey);
    if (selectedKey === 'Khác') {
      const currentCustom = customBankName.trim();
      setValue('bankName', currentCustom, { shouldValidate: true, shouldDirty: true });
      setValue('color', '#6B7280', { shouldValidate: true, shouldDirty: true });
      if (!deposit) {
        const displayLabel = currentCustom || t('savings.bankPresetOther') || 'Khác';
        setValue('name', formatDefaultDepositName(displayLabel, watchedMonths), {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    } else {
      const preset = BANK_PRESETS.find((b) => b.name === selectedKey);
      setValue('bankName', selectedKey, { shouldValidate: true, shouldDirty: true });
      setValue('color', preset?.color || '#0F766E', {
        shouldValidate: true,
        shouldDirty: true,
      });
      if (!deposit) {
        setValue('name', formatDefaultDepositName(selectedKey, watchedMonths), {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    }
  };

  const handleCustomBankChange = (val: string) => {
    setCustomBankName(val);
    setValue('bankName', val, { shouldValidate: true, shouldDirty: true });
    if (!deposit) {
      const displayLabel = val.trim() || t('savings.bankPresetOther') || 'Khác';
      setValue('name', formatDefaultDepositName(displayLabel, watchedMonths), {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  };

  const handleTenorSelect = (tenor: { months: number; rate: string }) => {
    setValue('termMonths', tenor.months, { shouldValidate: true, shouldDirty: true });
    setValue('interestRate', tenor.rate, { shouldValidate: true, shouldDirty: true });
    if (!deposit) {
      const bankLabel = watchedBank.trim() || 'Vietcombank';
      setValue('name', formatDefaultDepositName(bankLabel, tenor.months), {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  };

  const onSubmit = async (values: SavingsFormValues) => {
    try {
      if (deposit) {
        await updateMutation.mutateAsync({
          name: values.name,
          bankName: values.bankName,
          accountNumber: values.accountNumber || null,
          interestRate: values.interestRate,
          rolloverMethod: values.rolloverMethod as TermDepositRolloverMethod,
          targetWalletId: values.targetWalletId || null,
          notes: values.notes || null,
          color: values.color,
        });
        openSnackbar({ text: t('savings.updateSuccess'), type: 'success' });
      } else {
        await createMutation.mutateAsync({
          name: values.name,
          bankName: values.bankName,
          accountNumber: values.accountNumber || undefined,
          principalAmount: values.principalAmount,
          interestRate: values.interestRate,
          termMonths: values.termMonths,
          startDate: values.startDate,
          rolloverMethod: values.rolloverMethod as TermDepositRolloverMethod,
          targetWalletId: values.targetWalletId || undefined,
          sourceWalletId: fundingMode === 'TRANSFER' ? values.sourceWalletId || undefined : undefined,
          notes: values.notes || undefined,
          color: values.color,
        });
        openSnackbar({ text: t('savings.createSuccess'), type: 'success' });
        createSavingIdempotency.resetKey();
      }
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('common.error');
      openSnackbar({ text: msg, type: 'error' });
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={deposit ? t('savings.editTitle') : t('savings.createTitle')}
        footer={(
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 text-sm"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form={formId}
              disabled={isSubmitting}
              className="px-5 text-sm"
            >
              {isSubmitting
                ? t('common.saving')
                : deposit
                ? t('common.save')
                : t('savings.openNew')}
            </Button>
          </>
        )}
      >
        <form
          id={formId}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4 pt-1"
        >
          {/* Executive Artwork Preview Banner (Claymorphism) */}
          <div className="flex items-center gap-3 rounded-clay bg-clay-bg p-3.5 shadow-clay-pressed border border-clay-highlight/30">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-white shadow-clay-raised shrink-0 transition-all duration-200"
              style={{ backgroundColor: watchedColor || '#0F766E' }}
            >
              <BankIcon size={24} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-baloo font-bold text-sm text-clay-text leading-tight truncate">
                {watch('name') || t('savings.depositName')}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-clay-text-muted mt-0.5">
                <span className="font-semibold text-clay-primary">{watchedBank}</span>
                <span>•</span>
                <span>
                  {watchedMonths} {t('savings.months')}
                </span>
                <span>•</span>
                <span className="font-extrabold text-clay-income">
                  {watchedRate}%/{t('savings.year')}
                </span>
              </div>
            </div>
            {preview && (
              <div className="text-right shrink-0">
                <span className="block text-[10px] text-clay-text-muted">
                  {t('savings.interestExpected')}
                </span>
                <span className="font-baloo font-extrabold text-xs text-clay-income truncate block">
                  +{formatCurrency(Number(preview.estimatedInterest) || 0, 'VND')}
                </span>
              </div>
            )}
          </div>

          {/* Bank Selection Dropdown & Custom Bank Name Input */}
          <div className="flex flex-col gap-2.5">
            <Select
              label={t('savings.selectBank')}
              options={BANK_PRESETS.map((bank) => ({
                value: bank.name,
                label:
                  bank.name === 'Khác'
                    ? t('savings.bankPresetOther') || 'Khác (Nhập tên ngân hàng...)'
                    : bank.name,
              }))}
              value={selectedBankKey}
              onChange={(e) => handleBankDropdownChange(e.target.value)}
              disabled={isSubmitting}
              error={selectedBankKey !== 'Khác' ? errors.bankName?.message : undefined}
            />

            {selectedBankKey === 'Khác' && (
              <Input
                label={t('savings.otherBank')}
                placeholder={t('savings.otherBankPlaceholder')}
                value={customBankName}
                maxLength={50}
                onChange={(e) => handleCustomBankChange(e.target.value)}
                error={errors.bankName?.message}
                disabled={isSubmitting}
                autoFocus
              />
            )}
          </div>

          {/* Deposit Name & Account Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={t('savings.depositName')}
              placeholder={t('savings.depositName')}
              maxLength={50}
              error={errors.name?.message}
              disabled={isSubmitting}
              {...register('name')}
            />
            <Input
              label={t('savings.accountNumber')}
              placeholder="STK-XXXXX (tùy chọn)"
              maxLength={30}
              error={errors.accountNumber?.message}
              disabled={isSubmitting}
              {...register('accountNumber')}
            />
          </div>

          {/* Principal Amount with Money Input Formatter & Calculator */}
          <div>
            <div className="flex items-end gap-2">
              <div className="flex-1 min-w-0">
                <Controller
                  name="principalAmount"
                  control={control}
                  render={({ field }) => (
                    <Input
                      label={`${t('savings.principalAmount')} (VND)`}
                      inputMode="numeric"
                      placeholder="50,000,000"
                      className="tabular-nums font-baloo font-bold text-base"
                      error={errors.principalAmount?.message}
                      disabled={isSubmitting || Boolean(deposit)}
                      value={formatMoneyInput(field.value, intlLocale, 'VND')}
                      onChange={(event) =>
                        field.onChange(parseMoneyInput(event.target.value, intlLocale, 'VND'))
                      }
                    />
                  )}
                />
              </div>
              {!deposit && (
                <div className="flex flex-col items-center justify-end pb-0.5">
                  <CalculatorButton
                    id="btn-savings-calculator"
                    onClick={() => setIsCalculatorOpen(true)}
                    disabled={isSubmitting}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Tenor Quick Presets & Manual Inputs */}
          <div>
            <div className="flex justify-between items-center mb-1.5 px-1">
              <label className="font-nunito text-xs font-bold text-clay-text uppercase tracking-wider">
                {t('savings.termTenor')}
              </label>
              <span className="text-[11px] text-clay-primary font-medium">
                {t('savings.presetHint')}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 mb-2.5">
              {TENOR_PRESETS.map((p) => {
                const isSelected = Number(watchedMonths) === p.months;
                return (
                  <button
                    type="button"
                    key={p.months}
                    onClick={() => handleTenorSelect(p)}
                    className={`py-2 px-1 rounded-clay-sm text-center flex flex-col items-center justify-center transition-all duration-200 ease-in-out ${
                      isSelected
                        ? 'bg-clay-primary text-clay-on-primary shadow-clay-pressed font-bold border border-clay-primary-dark/30 scale-95'
                        : 'bg-clay-surface text-clay-text shadow-clay-raised border border-clay-highlight/40 hover:bg-clay-bg'
                    }`}
                  >
                    <span className="text-xs font-baloo font-bold">{p.months}T</span>
                    <span className="text-[10px] opacity-85 font-nunito">{p.rate}%</span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="number"
                label={t('savings.termMonths')}
                error={errors.termMonths?.message}
                disabled={isSubmitting || Boolean(deposit)}
                {...register('termMonths', { valueAsNumber: true })}
              />
              <Input
                type="number"
                step="0.01"
                label={t('savings.interestRate')}
                error={errors.interestRate?.message}
                disabled={isSubmitting}
                {...register('interestRate')}
              />
            </div>
          </div>

          {/* Start Date via LocalizedDateInput */}
          <Controller
            name="startDate"
            control={control}
            render={({ field }) => (
              <LocalizedDateInput
                showDayStepper
                label={t('savings.startDate')}
                error={errors.startDate?.message}
                disabled={isSubmitting || Boolean(deposit)}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />

          {/* Live Interest Calculator Box (Circular 14/2017/TT-NHNN) */}
          {preview && (
            <div className="rounded-clay bg-clay-surface p-3.5 border border-clay-highlight/40 shadow-clay-raised flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-clay-text-muted/15">
                <span className="text-xs font-baloo font-bold text-clay-primary uppercase tracking-wide flex items-center gap-1.5">
                  <PiggyBankIcon size={16} />
                  {t('savings.calculatorPreview')}
                </span>
                <span className="text-[10px] text-clay-text-muted font-nunito">
                  {t('savings.regulationNotice')}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center pt-0.5">
                <div className="flex flex-col p-2 rounded-clay-sm bg-clay-bg/70 shadow-clay-pressed">
                  <span className="text-[10px] text-clay-text-muted">{t('savings.actualDays')}</span>
                  <span className="font-baloo font-bold text-xs text-clay-text mt-0.5">
                    {preview.actualDays} {t('savings.days')}
                  </span>
                </div>
                <div className="flex flex-col p-2 rounded-clay-sm bg-clay-bg/70 shadow-clay-pressed">
                  <span className="text-[10px] text-clay-income font-semibold">
                    {t('savings.interestExpected')}
                  </span>
                  <span className="font-baloo font-extrabold text-xs text-clay-income truncate mt-0.5">
                    +{formatCurrency(Number(preview.estimatedInterest) || 0, 'VND')}
                  </span>
                </div>
                <div className="flex flex-col p-2 rounded-clay-sm bg-clay-bg/70 shadow-clay-pressed">
                  <span className="text-[10px] text-clay-primary font-semibold">
                    {t('savings.totalReturn')}
                  </span>
                  <span className="font-baloo font-extrabold text-xs text-clay-primary truncate mt-0.5">
                    {formatCurrency(Number(preview.totalAtMaturity) || 0, 'VND')}
                  </span>
                </div>
              </div>
              <div className="text-[11px] font-nunito text-clay-text-muted text-center pt-0.5 flex items-center justify-center gap-1">
                <span>{t('savings.maturityDateOn')}:</span>
                <span className="font-bold text-clay-text">{preview.maturityDate}</span>
              </div>
            </div>
          )}

          {/* Rollover Method Selector (Claymorphism Radio Cards) */}
          <fieldset className="flex flex-col gap-1.5">
            <legend className="px-1 font-nunito text-xs font-bold text-clay-text uppercase tracking-wider">
              {t('savings.selectRollover')}
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                {
                  id: 'ROLLOVER_ALL',
                  label: t('savings.rollover.all'),
                  desc: t('savings.rollover.allDesc'),
                },
                {
                  id: 'ROLLOVER_PRINCIPAL',
                  label: t('savings.rollover.principal'),
                  desc: t('savings.rollover.principalDesc'),
                },
                {
                  id: 'SETTLE_TO_WALLET',
                  label: t('savings.rollover.settle'),
                  desc: t('savings.rollover.settleDesc'),
                },
              ].map((method) => {
                const isSelected = watchedRollover === method.id;
                return (
                  <button
                    type="button"
                    key={method.id}
                    onClick={() =>
                      setValue('rolloverMethod', method.id as TermDepositRolloverMethod, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                    className={`p-3 rounded-clay-sm text-left flex flex-col justify-between transition-all duration-200 ease-in-out ${
                      isSelected
                        ? 'bg-clay-primary/15 border-2 border-clay-primary shadow-clay-pressed'
                        : 'bg-clay-surface border border-clay-highlight/40 shadow-clay-raised hover:bg-clay-bg active:shadow-clay-pressed'
                    }`}
                  >
                    <span
                      className={`text-xs font-baloo font-bold ${
                        isSelected ? 'text-clay-primary' : 'text-clay-text'
                      }`}
                    >
                      {method.label}
                    </span>
                    <span className="text-[10px] font-nunito text-clay-text-muted mt-1 leading-snug">
                      {method.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Funding Source Selector (Only on create new) */}
          {!deposit && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <label className="font-nunito text-xs font-bold text-clay-text uppercase tracking-wider">
                  {t('savings.fundingSource')}
                </label>
                <div className="flex items-center gap-1 p-0.5 rounded-full bg-clay-bg shadow-clay-pressed border border-clay-highlight/30">
                  <button
                    type="button"
                    onClick={() => setFundingMode('TRANSFER')}
                    className={`py-1 px-3 rounded-full text-xs font-baloo font-bold transition-all ${
                      fundingMode === 'TRANSFER'
                        ? 'bg-clay-primary text-clay-on-primary shadow-clay-raised'
                        : 'text-clay-text-muted hover:text-clay-text'
                    }`}
                  >
                    {t('savings.fundingTransfer')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFundingMode('INITIAL')}
                    className={`py-1 px-3 rounded-full text-xs font-baloo font-bold transition-all ${
                      fundingMode === 'INITIAL'
                        ? 'bg-clay-primary text-clay-on-primary shadow-clay-raised'
                        : 'text-clay-text-muted hover:text-clay-text'
                    }`}
                  >
                    {t('savings.fundingInitial')}
                  </button>
                </div>
              </div>

              {fundingMode === 'TRANSFER' && (
                <Controller
                  name="sourceWalletId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      label={t('savings.fundingSource')}
                      options={liquidWallets.map((w) => ({
                        value: w.id,
                        label: `${w.name} (${formatCurrency(Number(w.balance), 'VND')})`,
                      }))}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.sourceWalletId?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
              )}
            </div>
          )}

          {/* Target Settlement Wallet */}
          <Controller
            name="targetWalletId"
            control={control}
            render={({ field }) => (
              <Select
                label={t('savings.targetWallet')}
                options={[
                  { value: '', label: t('savings.selectWalletLater') },
                  ...liquidWallets.map((w) => ({
                    value: w.id,
                    label: `${w.name} (${formatCurrency(Number(w.balance), 'VND')})`,
                  })),
                ]}
                value={field.value || ''}
                onChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />

          {/* Notes */}
          <Input
            label={t('common.notes')}
            placeholder={t('savings.notesPlaceholder')}
            maxLength={200}
            error={errors.notes?.message}
            disabled={isSubmitting}
            {...register('notes')}
          />
        </form>
      </Modal>

      {/* Built-in Calculator Modal */}
      <CalculatorModal
        isOpen={isCalculatorOpen}
        initialAmount={watchedPrincipal || '0'}
        defaultCurrency="VND"
        onClose={() => setIsCalculatorOpen(false)}
        onApply={(calcValue) => {
          setValue('principalAmount', calcValue, { shouldValidate: true, shouldDirty: true });
          setIsCalculatorOpen(false);
        }}
      />
    </>
  );
};
