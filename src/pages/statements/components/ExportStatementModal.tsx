import React, { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useSnackbar } from "zmp-ui";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { EyeIcon, EyeOffIcon, LockIcon } from "@/components/ui/icons";
import { useInitiateStatementExport } from "@/hooks/use-statements";
import { useWallets } from "@/hooks/use-wallets";
import { TranslationFunction, useI18n } from "@/i18n";
import { addCalendarDays, todayInBusinessTime } from "@/lib/business-time";
import { getErrorMessage } from "@/lib/error-message";
import { StatementExportFormat } from "@/types/statement";

interface ExportStatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (jobId: string) => void;
}

const createExportSchema = (t: TranslationFunction) =>
  z
    .object({
      walletId: z.string().optional(),
      dateFrom: z.string().min(1, t("common.error")),
      dateTo: z.string().min(1, t("common.error")),
      format: z.enum(["XLSX", "PDF", "CSV"] as const),
      enablePassword: z.boolean(),
      password: z.string().optional(),
      passwordHint: z.string().max(100).optional(),
    })
    .refine((data) => data.dateFrom <= data.dateTo, {
      message: t("statement.errorDateRange") || "Ngày bắt đầu phải trước ngày kết thúc",
      path: ["dateTo"],
    })
    .refine(
      (data) => !data.enablePassword || (Boolean(data.password) && (data.password?.length ?? 0) >= 4),
      {
        message: t("statement.errorPasswordLength") || "Mật khẩu bảo vệ phải từ 4 ký tự trở lên",
        path: ["password"],
      },
    );

type ExportStatementFormValues = z.infer<ReturnType<typeof createExportSchema>>;

export const ExportStatementModal: React.FC<ExportStatementModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { t } = useI18n();
  const { openSnackbar } = useSnackbar();
  const formId = "export-statement-form";
  const [showPassword, setShowPassword] = useState(false);

  const defaultValues = useMemo<ExportStatementFormValues>(() => {
    const today = todayInBusinessTime();
    return {
      walletId: "",
      dateFrom: addCalendarDays(today, -30),
      dateTo: today,
      format: "XLSX",
      enablePassword: false,
      password: "",
      passwordHint: "",
    };
  }, []);

  const schema = useMemo(() => createExportSchema(t), [t]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ExportStatementFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  useEffect(() => {
    if (isOpen) {
      reset(defaultValues);
      setShowPassword(false);
    }
  }, [defaultValues, isOpen, reset]);

  const walletsQuery = useWallets({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });

  const exportMutation = useInitiateStatementExport();

  const selectedFormat = watch("format");
  const enablePassword = watch("enablePassword");
  const dateFrom = watch("dateFrom");
  const dateTo = watch("dateTo");

  const applyPreset = (preset: "thisMonth" | "lastMonth" | "thisYear" | "last30" | "last365") => {
    const today = todayInBusinessTime();
    const [year, month] = today.split("-").map(Number);

    if (preset === "thisMonth") {
      const from = `${today.slice(0, 7)}-01`;
      setValue("dateFrom", from, { shouldValidate: true });
      setValue("dateTo", today, { shouldValidate: true });
    } else if (preset === "lastMonth") {
      const prevMonthDate = new Date(Date.UTC(year, month - 2, 1));
      const lastDayPrevMonth = new Date(Date.UTC(year, month - 1, 0));
      setValue("dateFrom", prevMonthDate.toISOString().slice(0, 10), { shouldValidate: true });
      setValue("dateTo", lastDayPrevMonth.toISOString().slice(0, 10), { shouldValidate: true });
    } else if (preset === "thisYear") {
      setValue("dateFrom", `${today.slice(0, 4)}-01-01`, { shouldValidate: true });
      setValue("dateTo", today, { shouldValidate: true });
    } else if (preset === "last30") {
      setValue("dateFrom", addCalendarDays(today, -30), { shouldValidate: true });
      setValue("dateTo", today, { shouldValidate: true });
    } else if (preset === "last365") {
      setValue("dateFrom", addCalendarDays(today, -365), { shouldValidate: true });
      setValue("dateTo", today, { shouldValidate: true });
    }
  };

  const submitForm = (values: ExportStatementFormValues) => {
    exportMutation.mutate(
      {
        walletId: values.walletId || undefined,
        dateFrom: values.dateFrom,
        dateTo: values.dateTo,
        format: values.format,
        password: values.enablePassword ? values.password : undefined,
        passwordHint: values.enablePassword && values.passwordHint ? values.passwordHint : undefined,
      },
      {
        onSuccess: (result) => {
          openSnackbar({
            type: "success",
            text: t("statement.createSuccess") || "Đã tạo yêu cầu xuất sao kê thành công",
          });
          onSuccess?.(result.jobId);
          onClose();
        },
        onError: (err) => {
          openSnackbar({
            type: "error",
            text: getErrorMessage(err, t("statement.createFailed") || "Không thể khởi tạo xuất sao kê"),
          });
        },
      },
    );
  };

  const walletOptions = useMemo(
    () => [
      { value: "", label: t("statement.allWallets") || "Tất cả ví tài khoản" },
      ...(walletsQuery.data?.data.map((w) => ({
        value: w.id,
        label: `${w.name} (${w.currency})`,
      })) || []),
    ],
    [t, walletsQuery.data?.data],
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("statement.exportModalTitle") || "Xuất sao kê giao dịch"}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            className="px-4 text-sm font-bold"
            disabled={exportMutation.isPending}
            onClick={onClose}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            className="px-5 text-sm font-bold"
            disabled={exportMutation.isPending}
          >
            {exportMutation.isPending ? t("common.processing") : t("statement.startExport")}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit(submitForm)} className="flex flex-col gap-4 px-1 pb-1" noValidate>
        {/* Wallet Picker */}
        <Select
          label={t("statement.selectWallet") || "Ví tài khoản"}
          options={walletOptions}
          disabled={exportMutation.isPending || walletsQuery.isLoading}
          error={errors.walletId?.message}
          {...register("walletId")}
        />

        {/* Date Range Presets */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <span className="font-nunito text-sm font-semibold text-clay-text">
              {t("statement.dateRange") || "Kỳ sao kê"}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 px-0.5">
            {[
              { key: "last30", label: "30 ngày qua" },
              { key: "thisMonth", label: t("statement.presetThisMonth") || "Tháng này" },
              { key: "lastMonth", label: t("statement.presetLastMonth") || "Tháng trước" },
              { key: "thisYear", label: t("statement.presetThisYear") || "Năm nay" },
              { key: "last365", label: t("statement.presetLast365") || "365 ngày" },
            ].map((preset) => (
              <button
                key={preset.key}
                type="button"
                disabled={exportMutation.isPending}
                onClick={() => applyPreset(preset.key as any)}
                className="rounded-full bg-clay-bg px-3 py-1 font-nunito text-xs font-bold text-clay-text shadow-clay-pressed transition-all duration-150 hover:bg-clay-surface active:scale-95 disabled:opacity-50"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Controller
              name="dateFrom"
              control={control}
              render={({ field }) => (
                <LocalizedDateInput
                  type="date"
                  label={t("statement.dateFrom") || "Từ ngày"}
                  value={field.value}
                  max={dateTo || undefined}
                  disabled={exportMutation.isPending}
                  error={errors.dateFrom?.message}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />

            <Controller
              name="dateTo"
              control={control}
              render={({ field }) => (
                <LocalizedDateInput
                  type="date"
                  label={t("statement.dateTo") || "Đến ngày"}
                  value={field.value}
                  min={dateFrom || undefined}
                  disabled={exportMutation.isPending}
                  error={errors.dateTo?.message}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
          </div>
        </div>

        {/* Format Selector */}
        <div className="flex flex-col gap-2">
          <span className="px-1 font-nunito text-sm font-semibold text-clay-text">
            {t("statement.format") || "Định dạng tệp"}
          </span>
          <div className="grid grid-cols-3 gap-2.5 p-1">
            {[
              {
                id: "XLSX",
                title: "Excel (.xlsx)",
                desc: "4 sheet chi tiết",
              },
              {
                id: "PDF",
                title: "PDF (.pdf)",
                desc: "Chuẩn ngân hàng",
              },
              {
                id: "CSV",
                title: "CSV (.csv)",
                desc: "UTF-8 BOM",
              },
            ].map((f) => {
              const isSelected = selectedFormat === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  disabled={exportMutation.isPending}
                  onClick={() => setValue("format", f.id as StatementExportFormat, { shouldValidate: true })}
                  className={`flex flex-col rounded-clay-sm p-2.5 text-left border-2 transition-all duration-200 ease-in-out ${
                    isSelected
                      ? "border-clay-primary bg-clay-primary/15 shadow-clay-raised"
                      : "border-transparent bg-clay-bg shadow-clay-pressed hover:bg-clay-surface"
                  }`}
                >
                  <span className="font-baloo text-sm font-bold text-clay-text">{f.title}</span>
                  <span className="mt-0.5 font-nunito text-[11px] text-clay-text-muted">{f.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Password Protection Section */}
        <div className="flex flex-col gap-3 rounded-clay-sm bg-clay-bg p-3.5 shadow-clay-pressed">
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={enablePassword}
              disabled={exportMutation.isPending}
              onChange={(e) => setValue("enablePassword", e.target.checked, { shouldValidate: true })}
              className="h-4 w-4 accent-clay-primary"
            />
            <div className="flex items-center gap-1.5 font-nunito text-sm font-bold text-clay-text">
              <LockIcon size={16} className="text-clay-warning" />
              <span>{t("statement.protectWithPassword") || "Bảo vệ tệp bằng mật khẩu"}</span>
            </div>
          </label>

          {enablePassword && (
            <div className="flex flex-col gap-3 pt-1">
              <Input
                label={t("statement.password") || "Mật khẩu bảo vệ"}
                type={showPassword ? "text" : "password"}
                placeholder={t("statement.passwordPlaceholder") || "Nhập mật khẩu (tối thiểu 4 ký tự)"}
                autoComplete="new-password"
                disabled={exportMutation.isPending}
                error={errors.password?.message}
                endAdornment={
                  <button
                    type="button"
                    aria-label={t(showPassword ? "statement.hidePassword" : "statement.showPassword") || (showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu")}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((visible) => !visible)}
                    disabled={exportMutation.isPending}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-clay-text-muted transition-all duration-200 ease-in-out hover:bg-clay-primary/10 hover:text-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                  </button>
                }
                {...register("password")}
              />

              <Input
                label={t("statement.passwordHint") || "Gợi ý nhớ mật khẩu"}
                type="text"
                placeholder={t("statement.passwordHintPlaceholder") || "VD: Ngày sinh DDMMYYYY"}
                disabled={exportMutation.isPending}
                error={errors.passwordHint?.message}
                {...register("passwordHint")}
              />

              <p className="px-1 font-nunito text-[11px] italic text-clay-text-muted">
                {selectedFormat === "PDF"
                  ? "Tệp PDF sẽ được mã hóa toàn bộ; cần nhập mật khẩu để mở xem tài liệu."
                  : "Tệp Excel sẽ được khóa bảo vệ các trang tính chống chỉnh sửa số liệu giao dịch."}
              </p>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};
