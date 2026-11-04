import React, { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { CalculatorButton, CalculatorModal } from "@/components/ui/CalculatorModal";
import { TranslationFunction, useI18n } from "@/i18n";
import { useWallets } from "@/hooks/use-wallets";
import { useCategoryTree } from "@/hooks/use-categories";
import { getCategoryDisplayName } from "@/lib/category-format";
import { CategoryTreeNode, TransactionType } from "@/types/category";
import { CreateTransactionInput, Transaction, UpdateTransactionInput } from "@/types/transaction";
import { instantToBusinessDate, todayInBusinessTime } from "@/lib/business-time";
import { formatAmountInput, parseAmountInput, normalizeAmountInput } from "@/lib/money-input";

const amountPattern = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

const createTransactionSchema = (t: TranslationFunction) => z.object({
  amount: z.string().trim().min(1, t("validation.transactionAmountRequired"))
    .regex(amountPattern, t("validation.transactionAmountInvalid"))
    .refine((val) => Number(val) > 0, t("validation.transactionAmountInvalid")),
  type: z.enum(["INCOME", "EXPENSE"]),
  walletId: z.string().min(1, t("validation.transactionWalletRequired")),
  categoryId: z.string().min(1, t("validation.transactionCategoryRequired")),
  date: z.string().min(1, t("validation.transactionDateRequired")),
  description: z.string().max(500, t("validation.transactionDescriptionMax")).optional().or(z.literal("")),
  location: z.string().max(200, t("validation.transactionLocationMax")).optional().or(z.literal("")),
});

type TransactionFormValues = z.infer<ReturnType<typeof createTransactionSchema>>;

export interface PrefilledTransactionData {
  amount?: string;
  type?: TransactionType;
  walletId?: string;
  categoryId?: string;
  date?: string;
  description?: string;
  location?: string;
}

interface TransactionFormModalProps {
  isOpen: boolean;
  transaction?: Transaction;
  initialValues?: PrefilledTransactionData;
  initialReceiptFile?: File | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (
    input: CreateTransactionInput | UpdateTransactionInput,
    receiptFile: File | null,
    deleteReceipt: boolean
  ) => void;
}

interface FlatCategoryOption {
  category: CategoryTreeNode;
  depth: number;
}

function flattenTree(nodes: CategoryTreeNode[] = [], depth = 0): FlatCategoryOption[] {
  const result: FlatCategoryOption[] = [];
  for (const node of nodes || []) {
    result.push({ category: node, depth });
    if (node.children && node.children.length > 0) {
      result.push(...flattenTree(node.children, depth + 1));
    }
  }
  return result;
}

const getLocalDateString = (dateInput?: string | Date) => {
  if (!dateInput) return todayInBusinessTime();
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) return dateInput;
  return instantToBusinessDate(dateInput);
};

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  isOpen,
  transaction,
  initialValues,
  initialReceiptFile,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const { t, intlLocale } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(initialReceiptFile || null);
  const [selectedFilePreviewUrl, setSelectedFilePreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [deleteCurrentReceipt, setDeleteCurrentReceipt] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);

  const walletsQuery = useWallets({
    includeArchived: false,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });

  const categoriesQuery = useCategoryTree({
    source: "ALL",
    includeArchived: false,
  });

  const schema = useMemo(() => createTransactionSchema(t), [t]);
  const formId = transaction ? `edit-transaction-${transaction.id}` : "create-transaction";

  const defaultValues = useMemo<TransactionFormValues>(() => {
    if (transaction) {
      const walletCurrency = walletsQuery.data?.data?.find((w) => w.id === transaction.walletId)?.currency || "VND";
      return {
        amount: normalizeAmountInput(transaction.amount, walletCurrency),
        type: transaction.type,
        walletId: transaction.walletId,
        categoryId: transaction.categoryId,
        date: getLocalDateString(transaction.date),
        description: transaction.description || "",
        location: transaction.location || "",
      };
    }
    const initialWalletCurrency = walletsQuery.data?.data?.find((w) => w.id === initialValues?.walletId)?.currency || "VND";
    return {
      amount: normalizeAmountInput(initialValues?.amount, initialWalletCurrency),
      type: initialValues?.type || "EXPENSE",
      walletId: initialValues?.walletId || "",
      categoryId: initialValues?.categoryId || "",
      date: getLocalDateString(initialValues?.date),
      description: initialValues?.description || "",
      location: initialValues?.location || "",
    };
  }, [transaction, initialValues, walletsQuery.data?.data]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const selectedWalletId = watch("walletId");
  const selectedWallet = walletsQuery.data?.data?.find((w) => w.id === selectedWalletId);
  const selectedCurrency = selectedWallet?.currency || "VND";
  const isVnd = selectedCurrency.trim().toUpperCase() === "VND";

  useEffect(() => {
    if (isVnd) {
      const current = watch("amount");
      if (current && current.includes(".")) {
        const normalized = normalizeAmountInput(current, "VND");
        if (normalized !== current) {
          setValue("amount", normalized, { shouldValidate: true, shouldDirty: true });
        }
      }
    }
  }, [isVnd, setValue, watch]);

  useEffect(() => {
    if (isOpen) {
      reset(defaultValues);
      setSelectedFile(initialReceiptFile || null);
      setFileError(null);
      setDeleteCurrentReceipt(false);
    }
  }, [defaultValues, initialReceiptFile, isOpen, reset]);

  useEffect(() => {
    if (!selectedFile?.type.startsWith("image/")) {
      setSelectedFilePreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setSelectedFilePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const selectedType = watch("type") as TransactionType;
  const selectedCategoryId = watch("categoryId");
  const selectedDate = watch("date");

  // Pre-select default wallet when creating a transaction
  useEffect(() => {
    if (!isOpen) return;
    if (transaction) return; // Only for creation mode

    const wallets = walletsQuery.data?.data || [];
    if (wallets.length > 0 && !selectedWalletId) {
      const defaultWallet = wallets.find((w) => w.isDefault && !w.isArchived) || wallets.find((w) => !w.isArchived);
      if (defaultWallet) {
        setValue("walletId", defaultWallet.id, { shouldValidate: true });
      }
    }
  }, [walletsQuery.data?.data, isOpen, transaction, selectedWalletId, setValue]);

  // Flat categories filtered by current type (INCOME/EXPENSE)
  const categoryOptions = useMemo(() => {
    const tree = categoriesQuery.data?.data || [];
    const flat = flattenTree(tree);

    const filtered = flat.filter(
      ({ category: item }) => item.type === selectedType && !item.isArchived
    );

    // If editing and the transaction's category is archived/missing, temporarily add it
    if (transaction && transaction.category && transaction.type === selectedType) {
      const isAlreadyIncluded = filtered.some(({ category: item }) => item.id === transaction.categoryId);
      if (!isAlreadyIncluded) {
        filtered.unshift({
          category: {
            ...transaction.category,
            parentId: null,
            isSystem: false,
            isArchived: true,
            createdAt: "",
            updatedAt: "",
            children: [],
          },
          depth: 0,
        });
      }
    }

    return [
      { value: "", label: t("transaction.selectCategory") },
      ...filtered.map(({ category: item, depth }) => ({
        value: item.id,
        label: `${"— ".repeat(Math.min(depth, 3))}${getCategoryDisplayName(item, t)}${
          item.isArchived ? ` (${t("common.archived")})` : ""
        }`,
      })),
    ];
  }, [categoriesQuery.data?.data, selectedType, transaction, t]);

  // Active wallets list
  const walletOptions = useMemo(() => {
    const list = walletsQuery.data?.data || [];
    const filtered = list.filter((w) => !w.isArchived && w.myRole !== "VIEWER");

    // If editing and the wallet is archived, temporarily append it
    if (transaction && transaction.wallet) {
      const isAlreadyIncluded = filtered.some((w) => w.id === transaction.walletId);
      if (!isAlreadyIncluded) {
        filtered.unshift({
          ...transaction.wallet,
          balance: "0",
          icon: null,
          color: null,
          description: null,
          isDefault: false,
          isArchived: true,
          createdAt: "",
          updatedAt: "",
        });
      }
    }

    return [
      { value: "", label: t("transaction.selectWallet") },
      ...filtered.map((w) => ({
        value: w.id,
        label: `${w.name} (${w.currency})${w.isShared ? ` [${t("sharedWallet.card.sharedTag")}]` : ""}${w.isArchived ? ` (${t("common.archived")})` : ""}`,
      })),
    ];
  }, [walletsQuery.data?.data, transaction, t]);

  // Adjust category if the type switches
  useEffect(() => {
    if (selectedCategoryId) {
      const currentCategoryOption = categoryOptions.find(
        (opt) => opt.value === selectedCategoryId
      );
      if (!currentCategoryOption) {
        setValue("categoryId", "");
      }
    }
  }, [selectedType, categoryOptions, selectedCategoryId, setValue]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setFileError(t("validation.receiptSizeLimit"));
      return;
    }

    // Validate mime-type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      setFileError(t("validation.receiptTypeInvalid"));
      return;
    }

    setSelectedFile(file);
    setDeleteCurrentReceipt(false);
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const submitForm = (values: TransactionFormValues) => {
    if (fileError) return;

    const payload = {
      amount: values.amount,
      type: values.type,
      walletId: values.walletId,
      categoryId: values.categoryId,
      date: values.date,
      description: values.description?.trim() || null,
      location: values.location?.trim() || null,
    };

    onSubmit(payload, selectedFile, deleteCurrentReceipt);
  };

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={transaction ? t("transaction.edit") : t("transaction.create")}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            className="px-4 text-sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            className="px-4 text-sm"
            disabled={isSubmitting || Boolean(fileError)}
          >
            {isSubmitting ? t("common.saving") : transaction ? t("common.save") : t("transaction.create")}
          </Button>
        </>
      }
    >
      <form id={formId} className="flex flex-col gap-4" onSubmit={handleSubmit(submitForm)}>
        <div className="flex items-end gap-2.5">
          {/* Loại giao dịch */}
          <div className="flex-1 min-w-0">
            <Select
              label={t("transaction.type")}
              options={[
                { value: "EXPENSE", label: t("transaction.typeExpense") },
                { value: "INCOME", label: t("transaction.typeIncome") },
              ]}
              disabled={isSubmitting}
              {...register("type")}
            />
          </div>

          {/* Nút Máy tính (sau Loại giao dịch, trước Số tiền) */}
          <div className="flex flex-col gap-2 shrink-0">
            <span className="font-nunito font-semibold text-sm px-1 invisible select-none" aria-hidden="true">
              &nbsp;
            </span>
            <CalculatorButton
              id="btn-transaction-calculator"
              onClick={() => setIsCalculatorOpen(true)}
              disabled={isSubmitting}
            />
          </div>

          {/* Số tiền */}
          <div className="flex-[1.2] min-w-0">
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  label={t("transaction.amount")}
                  inputMode={isVnd ? "numeric" : "decimal"}
                  placeholder={t("transaction.amountPlaceholder")}
                  error={errors.amount?.message}
                  disabled={isSubmitting}
                  className="tabular-nums font-semibold"
                  value={formatAmountInput(field.value, intlLocale, selectedCurrency)}
                  onChange={(event) => field.onChange(parseAmountInput(event.target.value, intlLocale, selectedCurrency))}
                />
              )}
            />
          </div>
        </div>

        {/* Quick Amount Chips (CRO: One-tap amount selection) */}
        {isVnd && (
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 px-0.5 -mt-1">
            <span className="text-[11px] font-semibold text-clay-text-muted shrink-0">Cộng nhanh:</span>
            {[20000, 50000, 100000, 200000, 500000].map((quickAmount) => (
              <button
                key={quickAmount}
                type="button"
                onClick={() => {
                  const currentVal = Number(watch("amount") || 0);
                  const newVal = currentVal > 0 ? (currentVal + quickAmount).toString() : quickAmount.toString();
                  setValue("amount", newVal, { shouldValidate: true, shouldDirty: true });
                }}
                className="px-2 py-0.5 rounded-full bg-clay-surface border border-clay-highlight/60 text-clay-text text-[11px] font-bold shadow-clay-raised hover:bg-clay-primary/10 active:scale-95 transition-all touch-manipulation whitespace-nowrap cursor-pointer shrink-0"
              >
                +{quickAmount >= 1000000 ? `${quickAmount / 1000000}M` : `${quickAmount / 1000}k`}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Select
            label={t("transaction.wallet")}
            options={walletOptions}
            error={errors.walletId?.message}
            disabled={isSubmitting || walletsQuery.isLoading}
            {...register("walletId")}
          />

          <Select
            label={t("transaction.category")}
            options={categoryOptions}
            error={errors.categoryId?.message}
            disabled={isSubmitting || categoriesQuery.isLoading}
            {...register("categoryId")}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <LocalizedDateInput
            label={t("transaction.date")}
            type="date"
            value={selectedDate}
            error={errors.date?.message}
            disabled={isSubmitting}
            {...register("date")}
          />

          <Input
            label={t("transaction.location")}
            placeholder={t("transaction.locationPlaceholder")}
            error={errors.location?.message}
            disabled={isSubmitting}
            {...register("location")}
          />
        </div>

        <Input
          label={t("transaction.description")}
          placeholder={t("transaction.descriptionPlaceholder")}
          error={errors.description?.message}
          disabled={isSubmitting}
          {...register("description")}
        />

        {/* Receipt Attachment Interface */}
        <div className="flex flex-col gap-2">
          <span className="px-1 font-nunito text-sm font-semibold text-clay-text">
            {t("transaction.receipt")}
          </span>

          <input
            type="file"
            ref={fileInputRef}
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={handleFileChange}
            disabled={isSubmitting}
          />

          {selectedFile ? (
            /* User selected a new file locally */
            <div className="flex flex-col gap-3 rounded-clay bg-clay-primary/10 p-3 shadow-clay-pressed border border-clay-primary/20">
              <div className="flex items-center justify-between">
                <div className="flex min-w-0 items-center gap-3 pr-2">
                  {selectedFilePreviewUrl ? (
                    <img
                      src={selectedFilePreviewUrl}
                      alt={t("transaction.receipt")}
                      className="h-12 w-12 shrink-0 rounded-clay-sm border border-clay-primary/20 object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-clay-sm bg-clay-primary/10 font-baloo text-xs font-bold text-clay-primary shadow-clay-pressed">
                      PDF
                    </div>
                  )}
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-nunito text-sm font-bold text-clay-text">
                      {selectedFile.name}
                    </span>
                    <span className="clay-caption">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={t("common.delete")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-clay-expense text-white shadow-clay-raised hover:scale-105 transition-all duration-200"
                  onClick={removeSelectedFile}
                  disabled={isSubmitting}
                >
                  ✕
                </button>
              </div>
              {selectedFilePreviewUrl && (
                <img
                  src={selectedFilePreviewUrl}
                  alt={t("transaction.receipt")}
                  className="max-h-56 w-full rounded-clay-sm border border-clay-highlight/20 object-contain"
                />
              )}
            </div>
          ) : transaction?.receiptUrl && !deleteCurrentReceipt ? (
            /* Transaction already has a receipt, show replace or delete controls */
            <div className="flex items-center justify-between rounded-clay bg-clay-bg p-3 shadow-clay-pressed border border-clay-highlight/30">
              <div className="flex flex-col min-w-0">
                <span className="font-nunito text-sm font-bold text-clay-text">
                  ✓ {t("transaction.receipt")}
                </span>
                <span className="clay-caption truncate text-clay-primary font-semibold">
                  {t("transaction.detail")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="rounded-clay-sm bg-clay-primary text-white text-xs font-bold px-3 py-1.5 shadow-clay-raised transition-all duration-200 hover:scale-105 active:scale-95"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSubmitting}
                >
                  {t("transaction.changeReceipt")}
                </button>
                <button
                  type="button"
                  className="rounded-clay-sm bg-clay-expense text-white text-xs font-bold px-3 py-1.5 shadow-clay-raised transition-all duration-200 hover:scale-105 active:scale-95"
                  onClick={() => setDeleteCurrentReceipt(true)}
                  disabled={isSubmitting}
                >
                  {t("common.delete")}
                </button>
              </div>
            </div>
          ) : (
            /* Empty state: Click to browse */
            <button
              type="button"
              className="flex flex-col items-center justify-center rounded-clay border-2 border-dashed border-clay-primary/30 bg-clay-bg/40 p-5 text-center transition-all duration-200 ease-in-out hover:bg-clay-primary/5 hover:border-clay-primary/50 shadow-clay-pressed"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-clay-primary mb-1"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5 5-5 5 5m-5-5v12" />
              </svg>
              <span className="font-nunito text-sm font-bold text-clay-text">
                {t("transaction.uploadReceipt")}
              </span>
              <span className="clay-caption mt-0.5 text-clay-text-muted">
                {t("transaction.receiptSizeHint")}
              </span>
            </button>
          )}

          {fileError && (
            <span className="font-nunito text-xs text-clay-expense px-1 mt-1 font-semibold">
              ✕ {fileError}
            </span>
          )}

          {deleteCurrentReceipt && (
            <div className="flex items-center justify-between rounded-clay bg-clay-expense/10 p-2.5 border border-clay-expense/30">
              <span className="font-nunito text-xs font-semibold text-clay-expense">
                ⚠ {t("transaction.receipt")} {t("common.archived").toLowerCase()}
              </span>
              <button
                type="button"
                className="text-xs font-bold text-clay-primary underline"
                onClick={() => setDeleteCurrentReceipt(false)}
                disabled={isSubmitting}
              >
                {t("common.retry")}
              </button>
            </div>
          )}
        </div>
      </form>
    </Modal>

    <CalculatorModal
      isOpen={isCalculatorOpen}
      onClose={() => setIsCalculatorOpen(false)}
      initialAmount={watch("amount")}
      defaultCurrency={walletsQuery.data?.data?.find((w) => w.id === watch("walletId"))?.currency || "VND"}
      onApply={(calculatedAmount) => {
        setValue("amount", calculatedAmount, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }}
    />
  </>
  );
};
