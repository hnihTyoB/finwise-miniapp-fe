import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "zmp-sdk";
import { useSnackbar } from "zmp-ui";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { AlertTriangleIcon, CheckIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { useIdempotencyKey } from "@/hooks/use-idempotency-key";
import { useExtractReceipt } from "@/hooks/use-ai-assistant";
import { useWallets, walletKeys } from "@/hooks/use-wallets";
import { useCategoryTree } from "@/hooks/use-categories";
import { transactionKeys } from "@/hooks/use-transactions";
import { reportKeys } from "@/hooks/use-reports";
import { transactionService } from "@/services/transaction.service";
import { formatBusinessDate, todayInBusinessTime } from "@/lib/business-time";
import { getCategoryDisplayName } from "@/lib/category-format";
import { formatAmountInput, parseAmountInput } from "@/lib/money-input";
import {
  generateSampleReceiptFile,
  SAMPLE_RECEIPT_PRESETS,
  SampleReceiptPresetKey,
} from "@/lib/sample-receipt-generator";
import { ExtractReceiptData } from "@/types/ai";
import { CategoryTreeNode } from "@/types/category";
import { AIErrorState } from "./AIErrorState";

export interface ReceiptTransactionPrefill {
  amount: string;
  type: "EXPENSE" | "INCOME";
  walletId?: string;
  categoryId: string;
  date: string;
  description: string;
  location: string;
}

interface ReceiptScannerViewProps {
  onTransactionPrefill: (prefill: ReceiptTransactionPrefill, receiptFile: File | null) => void;
  onSaved?: () => void;
  onClose?: () => void;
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

interface SavedSummary {
  amount: string;
  currency: string;
  walletName: string;
  description: string;
  type: "EXPENSE" | "INCOME";
  receiptAttached: boolean;
}

export const ReceiptScannerView: React.FC<ReceiptScannerViewProps> = ({
  onTransactionPrefill,
  onSaved,
  onClose,
}) => {
  const { formatCurrency, formatNumber, intlLocale, t } = useI18n();
  const { openSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const extractMutation = useExtractReceipt();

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

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractReceiptData | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loadingPreset, setLoadingPreset] = useState<SampleReceiptPresetKey | null>(null);

  // Inline 1-tap quick-edit form state
  const [txType, setTxType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [amount, setAmount] = useState("");
  const [walletId, setWalletId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(todayInBusinessTime());
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSummary, setSavedSummary] = useState<SavedSummary | null>(null);
  const saveIdempotency = useIdempotencyKey();

  const activeWallets = useMemo(
    () => (walletsQuery.data?.data || []).filter((w) => !w.isArchived && w.myRole !== "VIEWER"),
    [walletsQuery.data?.data],
  );

  const selectedWallet = useMemo(
    () => activeWallets.find((w) => w.id === walletId),
    [activeWallets, walletId],
  );
  const selectedCurrency = selectedWallet?.currency || extractedData?.currency || "VND";

  const flatCategories = useMemo(
    () => flattenTree(categoriesQuery.data?.data || []),
    [categoriesQuery.data?.data],
  );

  const filteredCategoryOptions = useMemo(() => {
    const matching = flatCategories.filter(
      ({ category }) => category.type === txType && !category.isArchived,
    );
    return matching.map(({ category, depth }) => ({
      value: category.id,
      label: `${"— ".repeat(Math.min(depth, 2))}${getCategoryDisplayName(category, t)}`,
    }));
  }, [flatCategories, txType, t]);

  // Pre-select default wallet whenever activeWallets load
  useEffect(() => {
    if (walletId || activeWallets.length === 0) return;
    const defaultWallet = activeWallets.find((w) => w.isDefault) || activeWallets[0];
    if (defaultWallet) {
      setWalletId(defaultWallet.id);
    }
  }, [activeWallets, walletId]);

  // Ensure categoryId stays valid when txType or categories update
  useEffect(() => {
    if (!extractedData) return;
    if (filteredCategoryOptions.length === 0) return;
    const exists = filteredCategoryOptions.some((opt) => opt.value === categoryId);
    if (!exists) {
      setCategoryId(filteredCategoryOptions[0].value);
    }
  }, [extractedData, filteredCategoryOptions, categoryId]);

  useEffect(() => {
    if (!selectedFile?.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const handleFileSelected = useCallback(
    (file: File) => {
      extractMutation.reset();
      setFileError(null);
      setFormError(null);
      setSavedSummary(null);
      saveIdempotency.resetKey();

      if (file.size > 5 * 1024 * 1024) {
        setFileError(t("validation.receiptSizeLimit"));
        return;
      }

      const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
      if (!allowedTypes.includes(file.type)) {
        setFileError(t("validation.receiptTypeInvalid"));
        return;
      }

      setSelectedFile(file);
      setExtractedData(null);

      extractMutation.mutate(
        {
          file,
          hints: {
            languageHint: intlLocale.startsWith("vi") ? "vi" : "en",
            currencyHint: "VND",
          },
        },
        {
          onSuccess: (res) => {
            if (res.success && res.data) {
              const raw = res.data as any;
              const detectedType: "EXPENSE" | "INCOME" =
                raw.transactionType === "INCOME" ? "INCOME" : "EXPENSE";
              const docType: "RECEIPT" | "BANK_TRANSFER" =
                raw.documentType === "BANK_TRANSFER" ? "BANK_TRANSFER" : "RECEIPT";
              const normalizedData: ExtractReceiptData = {
                documentType: docType,
                transactionType: detectedType,
                bankName: raw.bankName || null,
                referenceCode: raw.referenceCode || null,
                merchant: raw.merchant || raw.merchantName || null,
                transactionDate: raw.transactionDate || null,
                totalAmount: raw.totalAmount || null,
                currency: raw.currency || "VND",
                taxAmount: raw.taxAmount || null,
                category: raw.category || null,
                lineItems: Array.isArray(raw.lineItems) ? raw.lineItems : [],
                rawText: raw.rawText || "",
                confidence: typeof raw.confidence === "number" ? raw.confidence : 0.95,
                warnings: Array.isArray(raw.warnings) ? raw.warnings : [],
              };
              setExtractedData(normalizedData);

              // Populate inline 1-tap quick-edit fields
              setTxType(detectedType);
              setAmount(normalizedData.totalAmount || "");
              setDate(normalizedData.transactionDate || todayInBusinessTime());
              setCategoryId(normalizedData.category?.id || "");
              const itemCount = normalizedData.lineItems.length;
              const merchantName = normalizedData.merchant || "";
              if (docType === "BANK_TRANSFER" && normalizedData.referenceCode) {
                setDescription(
                  `${merchantName} (${normalizedData.referenceCode})`.trim(),
                );
              } else if (merchantName) {
                setDescription(
                  `${merchantName}${
                    itemCount > 0 ? ` (${t("ai.ocr.itemCount", { count: itemCount })})` : ""
                  }`,
                );
              } else {
                setDescription("");
              }
            }
          },
        },
      );
    },
    [extractMutation, intlLocale, t],
  );

  // Global Ctrl+V clipboard paste support for instant screenshot OCR on desktop
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (extractMutation.isPending || isSaving || savedSummary) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            const ext = item.type.split("/")[1] || "png";
            const file = new File([blob], `pasted-receipt-${Date.now()}.${ext}`, {
              type: item.type,
            });
            handleFileSelected(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [extractMutation.isPending, handleFileSelected, isSaving, savedSummary]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelected(file);
  };

  const handleCameraCapture = async () => {
    try {
      if (typeof api !== "undefined" && typeof (api as any).openCamera === "function") {
        const result = await (api as any).openCamera({ type: "photo" });
        if (result?.imagePath) {
          const response = await fetch(result.imagePath);
          const blob = await response.blob();
          const file = new File([blob], `receipt_${Date.now()}.jpg`, { type: "image/jpeg" });
          handleFileSelected(file);
          return;
        }
      }
      cameraInputRef.current?.click();
    } catch {
      cameraInputRef.current?.click();
    }
  };

  const handleSampleBill = async (presetKey: SampleReceiptPresetKey) => {
    if (extractMutation.isPending || loadingPreset) return;
    setLoadingPreset(presetKey);
    try {
      const file = await generateSampleReceiptFile(presetKey);
      handleFileSelected(file);
    } finally {
      setLoadingPreset(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (extractMutation.isPending || isSaving) return;
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelected(file);
  };

  const handleOpenFullForm = () => {
    if (!extractedData) return;
    onTransactionPrefill(
      {
        amount,
        type: txType,
        walletId: walletId || undefined,
        categoryId,
        date: date || todayInBusinessTime(),
        description: description.trim(),
        location: extractedData.merchant || "",
      },
      selectedFile,
    );
  };

  const handleOneTapSave = async () => {
    setFormError(null);
    const numericAmount = Number(amount);
    if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0 || !walletId || !categoryId) {
      setFormError(t("ai.ocr.fillRequiredFields"));
      return;
    }

    setIsSaving(true);
    let receiptAttached = false;
    try {
      const created = await transactionService.createTransaction({
        amount,
        type: txType,
        walletId,
        categoryId,
        date: date || todayInBusinessTime(),
        description: description.trim() || null,
        location: extractedData?.merchant || null,
      }, saveIdempotency.getKey());
      saveIdempotency.resetKey();

      if (selectedFile && created.data?.id) {
        try {
          await transactionService.uploadReceipt(created.data.id, selectedFile);
          receiptAttached = true;
        } catch {
          openSnackbar({
            type: "warning",
            text: t("ai.ocr.receiptUploadWarning"),
          });
        }
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
        queryClient.invalidateQueries({ queryKey: walletKeys.all }),
        queryClient.invalidateQueries({ queryKey: reportKeys.all }),
      ]);

      setSavedSummary({
        amount,
        currency: selectedCurrency,
        walletName: selectedWallet?.name || t("transaction.wallet"),
        description: description.trim() || extractedData?.merchant || t("transaction.create"),
        type: txType,
        receiptAttached,
      });
      onSaved?.();
    } catch (error) {
      const msg = error instanceof Error ? error.message : t("transaction.createFailed");
      setFormError(msg);
      openSnackbar({ type: "error", text: msg });
    } finally {
      setIsSaving(false);
    }
  };

  const resetScan = () => {
    extractMutation.reset();
    setSelectedFile(null);
    setPreviewUrl(null);
    setExtractedData(null);
    setFileError(null);
    setFormError(null);
    setSavedSummary(null);
    setAmount("");
    setDescription("");
    setTxType("EXPENSE");
    setDate(todayInBusinessTime());
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const confidence = typeof extractedData?.confidence === "number" ? extractedData.confidence : 0.95;
  const confidenceClassName = extractedData
    ? confidence >= 0.8
      ? "border-clay-income/30 bg-clay-income/20 text-clay-income"
      : confidence >= 0.5
        ? "border-clay-warning/30 bg-clay-warning/20 text-clay-warning"
        : "border-clay-expense/30 bg-clay-expense/20 text-clay-expense"
    : "";

  const receiptCurrency = extractedData?.currency || "VND";
  const formatReceiptMoney = (value: string | null): string => {
    if (value === null) return "—";
    const num = Number(value);
    return Number.isFinite(num) ? formatCurrency(num, receiptCurrency) : "—";
  };

  const formattedTransactionDate = extractedData?.transactionDate
    ? formatBusinessDate(extractedData.transactionDate, intlLocale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "—";

  const localizeWarning = (warn: string): string => {
    const trimmed = warn.trim();
    const lower = trimmed.toLowerCase();
    if (
      lower === "please verify extracted values against the original receipt before creating a transaction." ||
      lower === "vui lòng đối chiếu các giá trị đã trích xuất với hóa đơn gốc trước khi tạo giao dịch."
    ) {
      return t("ai.ocr.defaultWarning");
    }
    if (
      lower.includes("hóa đơn mẫu mô phỏng trong chế độ dùng thử") ||
      lower.includes("sample receipt simulated in demo mode")
    ) {
      return t("ai.ocr.guestDemoWarning");
    }
    return trimmed;
  };

  const standardWarningTexts = [
    "please verify extracted values against the original receipt before creating a transaction.",
    "vui lòng đối chiếu các giá trị đã trích xuất với hóa đơn gốc trước khi tạo giao dịch.",
  ];

  const specificWarnings = Array.isArray(extractedData?.warnings)
    ? extractedData.warnings.filter(
        (w) => !standardWarningTexts.includes(w.trim().toLowerCase()),
      )
    : [];

  // ─── Saved Success State ────────────────────────────────────────────────────
  if (savedSummary) {
    return (
      <div className="flex flex-col items-center gap-4 px-3 py-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-clay-income/20 text-clay-income shadow-clay-raised">
          <CheckIcon size={32} />
        </div>
        <div className="space-y-1">
          <h4 className="font-baloo text-xl font-bold text-clay-income">
            {t("ai.ocr.saveSuccessTitle")}
          </h4>
          <p className="font-nunito text-sm text-clay-text-muted">
            {t("ai.ocr.saveSuccessDesc", {
              amount: formatCurrency(Number(savedSummary.amount) || 0, savedSummary.currency),
              wallet: savedSummary.walletName,
            })}
          </p>
        </div>
        <div className="w-full rounded-clay-sm bg-clay-bg p-3 text-left shadow-clay-pressed space-y-1">
          <p className="font-nunito text-sm font-bold text-clay-text truncate">
            {savedSummary.description}
          </p>
          {savedSummary.receiptAttached && (
            <p className="font-nunito text-xs font-semibold text-clay-income">
              ✓ {t("ai.ocr.receiptAttached")}
            </p>
          )}
        </div>
        <div className="flex w-full flex-col gap-2.5 pt-2 sm:flex-row">
          <Button
            type="button"
            variant="secondary"
            className="flex-1 text-xs font-bold"
            onClick={resetScan}
          >
            {t("ai.ocr.scanAnother")}
          </Button>
          {onClose && (
            <Button
              type="button"
              variant="primary"
              className="flex-1 text-xs font-bold"
              onClick={onClose}
            >
              {t("ai.ocr.done")}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-1 pb-4 pt-1">
      <section className="text-center">
        <p className="clay-caption max-w-sm mx-auto mb-3">{t("ai.ocr.subtitle")}</p>

        <input
          type="file"
          ref={fileInputRef}
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={handleInputChange}
          disabled={extractMutation.isPending || isSaving}
        />
        <input
          type="file"
          ref={cameraInputRef}
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleInputChange}
          disabled={extractMutation.isPending || isSaving}
        />

        {!selectedFile ? (
          <div className="flex flex-col gap-4">
            {/* Drag & Drop / Paste Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-clay border-2 border-dashed p-4 transition-all duration-200 ${
                isDragging
                  ? "border-clay-primary bg-clay-primary/15 scale-[1.01]"
                  : "border-clay-primary/30 bg-clay-bg/50 shadow-clay-pressed"
              }`}
            >
              <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="primary"
                  className="w-full px-5 py-2.5 text-xs font-bold sm:w-auto"
                  onClick={handleCameraCapture}
                  disabled={extractMutation.isPending}
                >
                  {t("ai.ocr.takePhoto")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full px-5 py-2.5 text-xs font-bold sm:w-auto"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={extractMutation.isPending}
                >
                  {t("ai.ocr.selectFile")}
                </Button>
              </div>
              <p className="mt-3 font-nunito text-[11px] font-medium text-clay-text-muted">
                {isDragging ? t("ai.ocr.dropActiveHint") : t("ai.ocr.pasteOrDropHint")}
              </p>
            </div>

            {/* 1-Tap Sample Bills for Instant Live Demo */}
            <div className="flex flex-col gap-2 text-left">
              <span className="px-1 font-nunito text-[11px] font-bold uppercase tracking-wider text-clay-text-muted">
                {t("ai.ocr.sampleBillsTitle")}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SAMPLE_RECEIPT_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    disabled={extractMutation.isPending || Boolean(loadingPreset)}
                    onClick={() => void handleSampleBill(preset.key)}
                    className="flex flex-col items-start gap-1 rounded-clay-sm border border-clay-highlight/50 bg-clay-surface p-2.5 text-left shadow-clay-raised transition-all duration-150 hover:-translate-y-0.5 hover:border-clay-primary/50 hover:bg-clay-primary/5 active:translate-y-0 active:shadow-clay-pressed disabled:opacity-60 cursor-pointer"
                  >
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                        preset.tag === "BANK_TRANSFER"
                          ? "bg-clay-info/15 text-clay-info"
                          : "bg-clay-warning/20 text-clay-text"
                      }`}
                    >
                      {preset.tag === "BANK_TRANSFER"
                        ? t("ai.ocr.docTypeBankTransfer")
                        : t("ai.ocr.docTypeReceipt")}
                    </span>
                    <span className="font-nunito text-xs font-bold text-clay-text leading-tight">
                      {t(preset.labelKey) || preset.fallbackLabel}
                    </span>
                    <span className="font-baloo text-xs font-bold text-clay-expense tabular-nums">
                      {preset.amountLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-clay bg-clay-bg p-3 shadow-clay-pressed border border-clay-highlight/30">
            <div className="flex items-center gap-3 min-w-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={t("ai.ocr.previewAlt")}
                  className="h-12 w-12 shrink-0 rounded-clay-sm object-cover border border-clay-primary/30"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-clay-sm bg-clay-primary/10 font-baloo text-xs font-bold text-clay-primary shadow-clay-pressed">
                  PDF
                </div>
              )}
              <div className="flex flex-col text-left min-w-0">
                <span className="font-nunito text-xs font-bold text-clay-text truncate">
                  {selectedFile.name}
                </span>
                <span className="clay-caption text-[10px]">
                  {formatNumber(selectedFile.size / 1024 / 1024, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })} MB
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="px-2 py-1 text-xs font-bold text-clay-expense"
              onClick={resetScan}
              disabled={extractMutation.isPending || isSaving}
            >
              {t("common.delete")}
            </Button>
          </div>
        )}

        {fileError && (
          <p className="mt-2 text-center font-nunito text-xs font-semibold text-clay-expense">
            {fileError}
          </p>
        )}

        {previewUrl && (
          <div className="mt-3 overflow-hidden rounded-clay bg-clay-bg p-2.5 shadow-clay-pressed border border-clay-highlight/30">
            <img
              src={previewUrl}
              alt={t("ai.ocr.previewAlt")}
              className="mx-auto max-h-56 w-full rounded-clay-sm object-contain"
            />
          </div>
        )}
      </section>

      {/* Extracting Loading Indicator */}
      {extractMutation.isPending && (
        <div className="animate-pulse rounded-clay bg-clay-primary/10 p-6 text-center">
          <h4 className="font-baloo text-base font-bold text-clay-primary mb-1">
            {t("ai.ocr.extracting")}
          </h4>
          <p className="clay-caption text-xs">{t("ai.ocr.extractingHint")}</p>
        </div>
      )}

      {/* Extraction Error */}
      {extractMutation.isError && (
        <AIErrorState
          error={extractMutation.error}
          showIcon={false}
          onRetry={() => selectedFile && extractMutation.mutate({ file: selectedFile })}
        />
      )}

      {/* OCR Result + Inline 1-Tap Quick-Edit & Save */}
      {extractedData && (
        <div className="flex flex-col gap-4 border-t border-clay-highlight/40 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h4 className="font-baloo text-base font-bold text-clay-text">
                {t("ai.ocr.resultTitle")}
              </h4>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  extractedData.documentType === "BANK_TRANSFER"
                    ? "bg-clay-info/15 text-clay-info"
                    : "bg-clay-warning/20 text-clay-text"
                }`}
              >
                {extractedData.documentType === "BANK_TRANSFER"
                  ? t("ai.ocr.docTypeBankTransfer")
                  : t("ai.ocr.docTypeReceipt")}
              </span>
            </div>
            <span
              className={`shrink-0 rounded-full border px-2.5 py-0.5 font-baloo text-xs font-bold shadow-clay-pressed ${confidenceClassName}`}
            >
              {t("ai.ocr.confidence")}:{" "}
              {formatNumber(confidence, {
                style: "percent",
                maximumFractionDigits: 0,
              })}
            </span>
          </div>

          {/* Bank Transfer Metadata Pills */}
          {(extractedData.bankName || extractedData.referenceCode) && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {extractedData.bankName && (
                <div className="rounded-clay-sm bg-clay-info/10 p-2.5 border border-clay-info/25">
                  <span className="block text-[10px] font-bold uppercase text-clay-text-muted">
                    {t("ai.ocr.bankName")}
                  </span>
                  <span className="font-nunito text-xs font-bold text-clay-info">
                    {extractedData.bankName}
                  </span>
                </div>
              )}
              {extractedData.referenceCode && (
                <div className="rounded-clay-sm bg-clay-info/10 p-2.5 border border-clay-info/25">
                  <span className="block text-[10px] font-bold uppercase text-clay-text-muted">
                    {t("ai.ocr.referenceCode")}
                  </span>
                  <span className="font-mono text-xs font-bold text-clay-text">
                    {extractedData.referenceCode}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Inline 1-Tap Editable Confirmation Card */}
          <div className="rounded-clay border border-clay-primary/25 bg-clay-primary/5 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-baloo text-sm font-bold text-clay-primary">
                {t("ai.ocr.quickEditTitle")}
              </span>
              <span className="clay-caption text-[11px]">{formattedTransactionDate}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Select
                label={t("transaction.type")}
                value={txType}
                onChange={(e) => setTxType(e.target.value as "EXPENSE" | "INCOME")}
                disabled={isSaving}
                options={[
                  { value: "EXPENSE", label: t("transaction.typeExpense") },
                  { value: "INCOME", label: t("transaction.typeIncome") },
                ]}
              />
              <Input
                label={t("transaction.amount")}
                inputMode={selectedCurrency.toUpperCase() === "VND" ? "numeric" : "decimal"}
                value={formatAmountInput(amount, intlLocale, selectedCurrency)}
                onChange={(e) => setAmount(parseAmountInput(e.target.value, intlLocale, selectedCurrency))}
                disabled={isSaving}
                className="font-bold tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Select
                label={t("transaction.wallet")}
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                disabled={isSaving || walletsQuery.isLoading}
                options={activeWallets.map((w) => ({
                  value: w.id,
                  label: `${w.name} (${w.currency})`,
                }))}
              />
              <Select
                label={t("transaction.category")}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={isSaving || categoriesQuery.isLoading}
                options={filteredCategoryOptions}
              />
            </div>

            <Input
              label={t("transaction.description")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSaving}
            />

            {formError && (
              <p className="font-nunito text-xs font-semibold text-clay-expense">{formError}</p>
            )}

            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="primary"
                className="flex-1 py-2.5 text-xs font-bold"
                disabled={isSaving}
                onClick={() => void handleOneTapSave()}
              >
                {isSaving ? t("ai.ocr.savingOneTap") : t("ai.ocr.saveOneTap")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="px-3 py-2 text-xs font-bold text-clay-primary"
                disabled={isSaving}
                onClick={handleOpenFullForm}
              >
                {t("ai.ocr.openFullForm")}
              </Button>
            </div>
          </div>

          {/* Line Items Table */}
          {Array.isArray(extractedData.lineItems) && extractedData.lineItems.length > 0 && (
            <div className="border-t border-clay-highlight/40 pt-3">
              <h5 className="mb-2 font-nunito text-xs font-bold text-clay-text">
                {t("ai.ocr.lineItems")} ({extractedData.lineItems.length})
              </h5>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-clay-highlight/40 text-clay-text-muted">
                      <th className="pb-1.5 font-semibold">{t("ai.ocr.item")}</th>
                      <th className="pb-1.5 font-semibold text-center">{t("ai.ocr.quantity")}</th>
                      <th className="pb-1.5 font-semibold text-right">{t("ai.ocr.price")}</th>
                      <th className="pb-1.5 font-semibold text-right">{t("ai.ocr.amount")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-clay-highlight/20 font-nunito">
                    {extractedData.lineItems.map((item, i) => (
                      <tr key={i}>
                        <td className="py-2 text-clay-text font-medium">{item.name}</td>
                        <td className="py-2 text-center text-clay-text-muted">
                          {item.quantity === null
                            ? "—"
                            : formatNumber(item.quantity, { maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2 text-right text-clay-text-muted">
                          {formatReceiptMoney(item.unitPrice)}
                        </td>
                        <td className="py-2 text-right font-bold text-clay-text">
                          {formatReceiptMoney(item.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {extractedData.rawText && (
            <details className="rounded-clay-sm border border-clay-highlight/40 bg-clay-bg p-3 shadow-clay-pressed">
              <summary className="cursor-pointer font-nunito text-xs font-bold text-clay-text focus:outline-none focus:ring-2 focus:ring-clay-primary/35">
                {t("ai.ocr.rawText")}
              </summary>
              <pre className="mt-2.5 whitespace-pre-wrap break-words font-nunito text-xs leading-relaxed text-clay-text-muted">
                {extractedData.rawText}
              </pre>
            </details>
          )}

          {/* AI Accuracy Disclaimer & Warnings */}
          <div className="rounded-xl border border-clay-warning/30 bg-clay-warning/10 p-3 text-left">
            <div className="flex items-start gap-2.5">
              <AlertTriangleIcon size={16} className="shrink-0 text-clay-warning mt-0.5" />
              <p className="font-nunito text-xs text-clay-text-muted leading-relaxed">
                {t("ai.ocr.disclaimer")}
              </p>
            </div>
            {specificWarnings.length > 0 && (
              <div className="mt-2 pt-2 border-t border-clay-warning/20 font-nunito text-[11px] text-clay-text-muted space-y-1 pl-6">
                {specificWarnings.map((warn, i) => (
                  <p key={i}>• {localizeWarning(warn)}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
