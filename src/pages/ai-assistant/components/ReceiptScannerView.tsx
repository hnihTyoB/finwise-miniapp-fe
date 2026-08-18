import React, { useEffect, useRef, useState } from "react";
import api from "zmp-sdk";
import { useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/i18n";
import { useExtractReceipt } from "@/hooks/use-ai-assistant";
import { formatBusinessDate } from "@/lib/business-time";
import { ExtractReceiptData } from "@/types/ai";
import { AIErrorState } from "./AIErrorState";

export const ReceiptScannerView: React.FC = () => {
  const navigate = useNavigate();
  const { formatCurrency, formatNumber, intlLocale, t } = useI18n();
  const extractMutation = useExtractReceipt();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractReceiptData | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile?.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const handleFileSelected = (file: File) => {
    extractMutation.reset();
    setFileError(null);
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

    // Auto trigger extraction
    extractMutation.mutate(
      { file },
      {
        onSuccess: (res) => {
          if (res.success && res.data) {
            setExtractedData(res.data);
          }
        },
      }
    );
  };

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
      fileInputRef.current?.click();
    } catch (error) {
      fileInputRef.current?.click();
    }
  };

  const handleConfirmTransaction = () => {
    if (!extractedData) return;

    const prefillData = {
      amount: extractedData.totalAmount || "",
      type: "EXPENSE" as const,
      categoryId: extractedData.category?.id || "",
      date: extractedData.transactionDate || "",
      description: extractedData.merchant
        ? `${extractedData.merchant}${
            extractedData.lineItems.length > 0
              ? ` (${t("ai.ocr.itemCount", { count: extractedData.lineItems.length })})`
              : ""
          }`
        : "",
      location: extractedData.merchant || "",
    };

    navigate("/transactions", {
      state: {
        prefill: prefillData,
        receiptFile: selectedFile,
      },
    });
  };

  const resetScan = () => {
    extractMutation.reset();
    setSelectedFile(null);
    setPreviewUrl(null);
    setExtractedData(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const confidenceClassName = extractedData
    ? extractedData.confidence >= 0.8
      ? "border-clay-income/30 bg-clay-income/20 text-clay-income"
      : extractedData.confidence >= 0.5
        ? "border-clay-warning/30 bg-clay-warning/20 text-clay-warning"
        : "border-clay-expense/30 bg-clay-expense/20 text-clay-expense"
    : "";

  const receiptCurrency = extractedData?.currency || "VND";
  const formatReceiptMoney = (value: string | null): string => {
    if (value === null) return "—";
    const amount = Number(value);
    return Number.isFinite(amount) ? formatCurrency(amount, receiptCurrency) : "—";
  };

  const formattedTransactionDate = extractedData?.transactionDate
    ? formatBusinessDate(extractedData.transactionDate, intlLocale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "—";

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* Upload Header Card */}
      <Card className="p-5 text-center border border-clay-highlight/40">
        <h3 className="mb-1 text-center font-baloo text-lg font-bold leading-tight text-clay-text">
          {t("ai.ocr.title")}
        </h3>
        <p className="clay-caption max-w-sm mx-auto mb-4">{t("ai.ocr.subtitle")}</p>

        <input
          type="file"
          ref={fileInputRef}
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={handleInputChange}
          disabled={extractMutation.isPending}
        />

        {!selectedFile ? (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="primary"
              className="w-full px-5 py-2.5 text-xs font-bold sm:w-auto"
              onClick={handleCameraCapture}
              disabled={extractMutation.isPending}
            >
              {t("ai.ocr.takePhoto")}
            </Button>
            <Button
              variant="secondary"
              className="w-full px-5 py-2.5 text-xs font-bold sm:w-auto"
              onClick={() => fileInputRef.current?.click()}
              disabled={extractMutation.isPending}
            >
              {t("ai.ocr.selectFile")}
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-clay bg-clay-bg p-3 shadow-clay-pressed border border-clay-highlight/30">
            <div className="flex items-center gap-3 min-w-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={t("ai.ocr.previewAlt")}
                  className="h-12 w-12 rounded-clay-sm object-cover border border-clay-primary/30"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-clay-sm bg-clay-primary/10 font-baloo text-xs font-bold text-clay-primary shadow-clay-pressed">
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
              variant="ghost"
              className="px-2 py-1 text-xs font-bold text-clay-expense"
              onClick={resetScan}
              disabled={extractMutation.isPending}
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
          <div className="mt-3 overflow-hidden rounded-clay bg-clay-bg p-3 shadow-clay-pressed border border-clay-highlight/30">
            <img
              src={previewUrl}
              alt={t("ai.ocr.previewAlt")}
              className="mx-auto max-h-64 w-full rounded-clay-sm object-contain"
            />
          </div>
        )}
      </Card>

      {/* Extracting Loading Indicator */}
      {extractMutation.isPending && (
        <Card className="p-8 text-center animate-pulse border border-clay-primary/30">
          <h4 className="font-baloo text-base font-bold text-clay-primary mb-1">
            {t("ai.ocr.extracting")}
          </h4>
          <p className="clay-caption text-xs">{t("ai.ocr.extractingHint")}</p>
        </Card>
      )}

      {/* Extraction Error */}
      {extractMutation.isError && (
        <AIErrorState
          error={extractMutation.error}
          showIcon={false}
          onRetry={() => selectedFile && extractMutation.mutate({ file: selectedFile })}
        />
      )}

      {/* OCR Result View */}
      {extractedData && (
        <div className="flex flex-col gap-4">
          {/* Main Attributes Card */}
          <Card className="p-5 border-2 border-clay-primary/30 relative">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h4 className="min-w-0 font-baloo text-base font-bold text-clay-text">
                {t("ai.ocr.resultTitle")}
              </h4>
              <span className={`shrink-0 rounded-full border px-3 py-1 font-baloo text-xs font-bold shadow-clay-pressed ${confidenceClassName}`}>
                {t("ai.ocr.confidence")}: {formatNumber(extractedData.confidence, {
                  style: "percent",
                  maximumFractionDigits: 0,
                })}
              </span>
            </div>

            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
                <span className="clay-caption block text-[10px] uppercase font-bold text-clay-text-muted">
                  {t("ai.ocr.merchant")}
                </span>
                <span className="break-words font-nunito text-sm font-bold text-clay-text">
                  {extractedData.merchant || "—"}
                </span>
              </div>

              <div className="min-w-0 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
                <span className="clay-caption block text-[10px] uppercase font-bold text-clay-text-muted">
                  {t("ai.ocr.totalAmount")}
                </span>
                <span className="break-words font-baloo text-base font-bold text-clay-expense">
                  {formatReceiptMoney(extractedData.totalAmount)}
                </span>
              </div>

              <div className="rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
                <span className="clay-caption block text-[10px] uppercase font-bold text-clay-text-muted">
                  {t("ai.ocr.date")}
                </span>
                <span className="font-nunito text-sm font-bold text-clay-text">
                  {formattedTransactionDate}
                </span>
              </div>

              <div className="rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
                <span className="clay-caption block text-[10px] uppercase font-bold text-clay-text-muted">
                  {t("ai.ocr.category")}
                </span>
                <span className="font-nunito text-sm font-bold text-clay-primary">
                  {extractedData.category?.name || t("common.default")}
                </span>
              </div>

              <div className="rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed sm:col-span-2">
                <span className="clay-caption block text-[10px] uppercase font-bold text-clay-text-muted">
                  {t("ai.ocr.taxAmount")}
                </span>
                <span className="break-words font-baloo text-sm font-bold text-clay-text">
                  {formatReceiptMoney(extractedData.taxAmount)}
                </span>
              </div>
            </div>

            {/* Line Items Table */}
            {extractedData.lineItems.length > 0 && (
              <div className="mt-2 border-t border-clay-highlight/40 pt-3">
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
              <details className="mt-4 rounded-clay-sm border border-clay-highlight/40 bg-clay-bg p-3 shadow-clay-pressed">
                <summary className="cursor-pointer font-nunito text-xs font-bold text-clay-text transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-clay-primary/35">
                  {t("ai.ocr.rawText")}
                </summary>
                <pre className="mt-3 whitespace-pre-wrap break-words font-nunito text-xs leading-relaxed text-clay-text-muted">
                  {extractedData.rawText}
                </pre>
              </details>
            )}

            {/* Warnings */}
            {extractedData.warnings.length > 0 && (
              <div className="mt-4 rounded-clay-sm bg-clay-warning/10 p-3 border border-clay-warning/30 text-xs font-medium text-clay-text space-y-1">
                <span className="block font-bold text-clay-warning">
                  {t("ai.ocr.warnings")}:
                </span>
                {extractedData.warnings.map((warn, i) => (
                  <p key={i}>• {warn}</p>
                ))}
              </div>
            )}

            {/* Confirm Create Transaction Action */}
            <div className="mt-5 pt-3 border-t border-clay-highlight/40 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="clay-caption text-xs text-left">{t("ai.ocr.confirmHint")}</span>
              <Button
                variant="primary"
                className="w-full px-6 py-2.5 text-xs font-bold shadow-clay-raised sm:w-auto"
                onClick={handleConfirmTransaction}
              >
                {t("ai.ocr.confirmTransaction")}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
