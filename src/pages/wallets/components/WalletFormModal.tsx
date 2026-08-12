import React, { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { WALLET_COLORS, WALLET_ICONS } from "@/lib/wallet-format";
import { Wallet, WalletInput } from "@/types/wallet";
import { WalletArtwork } from "@/components/shared/WalletArtwork";

const balancePattern = /^-?(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

function formatBalanceInput(value: string): string {
  if (!value || value === "-") {
    return value;
  }

  const isNegative = value.startsWith("-");
  const [integerPart, decimalPart] = value.replace("-", "").split(".");
  const groupedInteger = (integerPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `${isNegative ? "-" : ""}${groupedInteger}${decimalPart !== undefined ? `,${decimalPart}` : ""}`;
}

function parseBalanceInput(value: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return "";
  }

  const isNegative = trimmedValue.startsWith("-");
  const unsignedValue = trimmedValue.replace(/-/g, "");
  let integerDisplay = unsignedValue;
  let decimalDisplay: string | undefined;

  if (unsignedValue.includes(",")) {
    [integerDisplay, decimalDisplay] = unsignedValue.split(",", 2);
  } else if (/^\d+\.\d{0,2}$/.test(unsignedValue)) {
    // Also accept a decimal point when users paste values such as 1200.50.
    const separatorIndex = unsignedValue.lastIndexOf(".");
    integerDisplay = unsignedValue.slice(0, separatorIndex);
    decimalDisplay = unsignedValue.slice(separatorIndex + 1);
  }

  const integerDigits = integerDisplay.replace(/\D/g, "").slice(0, 16);
  const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, "") || "0";
  const decimalDigits = decimalDisplay?.replace(/\D/g, "").slice(0, 2);

  return `${isNegative ? "-" : ""}${normalizedInteger}${decimalDisplay !== undefined ? `.${decimalDigits}` : ""}`;
}

const walletFormSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên ví").max(100, "Tên ví tối đa 100 ký tự"),
  balance: z.string().trim().regex(balancePattern, "Số dư có tối đa 16 chữ số và 2 số thập phân"),
  currency: z.string().trim().length(3, "Mã tiền tệ gồm đúng 3 chữ cái").regex(/^[A-Za-z]{3}$/, "Mã tiền tệ chỉ gồm chữ cái"),
  icon: z.string().min(1),
  color: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/),
  description: z.string().trim().max(500, "Mô tả tối đa 500 ký tự"),
  isDefault: z.boolean(),
});

type WalletFormValues = z.infer<typeof walletFormSchema>;

interface WalletFormModalProps {
  isOpen: boolean;
  wallet?: Wallet;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: WalletInput) => void;
}

function getDefaultValues(wallet?: Wallet): WalletFormValues {
  return {
    name: wallet?.name || "",
    balance: wallet?.balance || "0",
    currency: wallet?.currency || "VND",
    icon: wallet?.icon || "wallet",
    color: wallet?.color || WALLET_COLORS[0],
    description: wallet?.description || "",
    isDefault: wallet?.isDefault || false,
  };
}

export const WalletFormModal: React.FC<WalletFormModalProps> = ({
  isOpen,
  wallet,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const formId = wallet ? `edit-wallet-${wallet.id}` : "create-wallet";
  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: getDefaultValues(wallet),
  });

  useEffect(() => {
    if (isOpen) {
      reset(getDefaultValues(wallet));
    }
  }, [isOpen, reset, wallet]);

  const selectedIcon = watch("icon");
  const selectedColor = watch("color");

  const submitForm = (values: WalletFormValues) => {
    onSubmit({
      name: values.name.trim(),
      balance: values.balance.trim(),
      currency: values.currency.trim().toUpperCase(),
      icon: values.icon,
      color: values.color,
      description: values.description.trim() || null,
      ...(!wallet ? { isDefault: values.isDefault } : {}),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={wallet ? "Chỉnh sửa ví" : "Tạo ví mới"}
      footer={(
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting} className="text-sm px-4">
            Hủy
          </Button>
          <Button type="submit" form={formId} disabled={isSubmitting} className="text-sm px-4">
            {isSubmitting ? "Đang lưu..." : wallet ? "Lưu thay đổi" : "Tạo ví"}
          </Button>
        </>
      )}
    >
      <form id={formId} onSubmit={handleSubmit(submitForm)} className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-clay bg-clay-bg p-3 shadow-clay-pressed">
          <WalletArtwork icon={selectedIcon} color={selectedColor} />
          <div>
            <p className="font-baloo font-bold text-clay-text">Xem trước ví</p>
            <p className="clay-caption">Chọn biểu tượng và màu nhận diện</p>
          </div>
        </div>

        <Input label="Tên ví *" placeholder="Ví dụ: Tiền mặt" error={errors.name?.message} disabled={isSubmitting} {...register("name")} />

        <div className="grid grid-cols-[1fr_96px] gap-3">
          <Controller
            name="balance"
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                label="Số dư *"
                inputMode="decimal"
                placeholder="0"
                error={errors.balance?.message}
                disabled={isSubmitting}
                className="text-right tabular-nums"
                value={formatBalanceInput(field.value)}
                onChange={(event) => field.onChange(parseBalanceInput(event.target.value))}
              />
            )}
          />
          <Input label="Tiền tệ *" maxLength={3} placeholder="VND" error={errors.currency?.message} disabled={isSubmitting} className="uppercase" {...register("currency")} />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 font-nunito text-sm font-semibold text-clay-text">Biểu tượng</legend>
          <div className="grid grid-cols-5 gap-2">
            {WALLET_ICONS.map((item) => (
              <button
                key={item.value}
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-pressed={selectedIcon === item.value}
                className={`flex justify-center rounded-clay-sm p-2 transition-all duration-200 ease-in-out ${selectedIcon === item.value ? "bg-clay-primary/20 shadow-clay-pressed" : "bg-clay-bg shadow-clay-raised"}`}
                onClick={() => setValue("icon", item.value, { shouldValidate: true })}
              >
                <WalletArtwork icon={item.value} color={selectedColor} size="sm" />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 font-nunito text-sm font-semibold text-clay-text">Màu ví</legend>
          <div className="flex gap-3 px-1">
            {WALLET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Chọn màu ${color}`}
                aria-pressed={selectedColor === color}
                className={`h-9 w-9 rounded-full border-2 transition-all duration-200 ease-in-out ${selectedColor === color ? "scale-110 border-clay-text shadow-clay-raised" : "border-clay-highlight/70"}`}
                style={{ backgroundColor: color }}
                onClick={() => setValue("color", color, { shouldValidate: true })}
              />
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${formId}-description`} className="px-1 font-nunito text-sm font-semibold text-clay-text">Mô tả</label>
          <textarea
            id={`${formId}-description`}
            rows={3}
            placeholder="Mục đích sử dụng ví..."
            disabled={isSubmitting}
            className={`w-full resize-none rounded-clay-sm border bg-clay-bg px-4 py-3 font-nunito text-base text-clay-text shadow-clay-pressed transition-all duration-200 ease-in-out placeholder:text-clay-text-muted/65 focus:border-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/20 ${errors.description ? "border-clay-expense" : "border-transparent"}`}
            {...register("description")}
          />
          {errors.description && <span className="px-1 font-nunito text-xs text-clay-expense">{errors.description.message}</span>}
        </div>

        {!wallet && (
          <label className="flex cursor-pointer items-start gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-clay-primary" disabled={isSubmitting} {...register("isDefault")} />
            <span>
              <span className="block font-nunito text-sm font-bold text-clay-text">Đặt làm ví mặc định</span>
              <span className="clay-caption block">Ví đầu tiên luôn tự động trở thành ví mặc định.</span>
            </span>
          </label>
        )}
      </form>
    </Modal>
  );
};
