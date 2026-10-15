import React, { useState, useMemo } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Tabs } from "@/components/ui/Tabs";
import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  IconGradients,
  ShieldIcon,
  AlertTriangleIcon,
  ClockIcon,
  ReportIcon,
} from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { backupService } from "@/services/backup.service";
import {
  BackupImportResult,
  BackupPreviewResponse,
  BalanceResolutionMode,
  WalletResolution,
} from "@/types/backup";
import { getErrorMessage } from "@/lib/error-message";

type TabType = "import" | "export";
type StepType = 1 | 2 | 3 | 4;

export const DataManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const { t, formatDate } = useI18n();

  const [activeTab, setActiveTab] = useState<TabType>("import");
  const [currentStep, setCurrentStep] = useState<StepType>(1);

  // ── Step 1 State (File & Decryption Password) ──────────────────────────
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isFileEncrypted, setIsFileEncrypted] = useState(false);
  const [decryptPassword, setDecryptPassword] = useState("");
  const [showDecryptPassword, setShowDecryptPassword] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // ── Step 2 State (Preview & Analysis) ──────────────────────────────────
  const [previewData, setPreviewData] = useState<BackupPreviewResponse | null>(null);

  // ── Step 3 State (Conflict Resolution) ─────────────────────────────────
  const [walletResolutions, setWalletResolutions] = useState<Record<string, WalletResolution>>({});
  const [balanceMode, setBalanceMode] = useState<BalanceResolutionMode>("ACCUMULATE");

  // ── Step 4 State (Execution & Progress) ────────────────────────────────
  const [isImporting, setIsImporting] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressStageText, setProgressStageText] = useState("");
  const [importResult, setImportResult] = useState<BackupImportResult | null>(null);

  // ── Export Tab State ───────────────────────────────────────────────────
  const [exportPassword, setExportPassword] = useState("");
  const [showExportPassword, setShowExportPassword] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const tabs = [
    { key: "import", label: t("dataManagement.tabs.import") },
    { key: "export", label: t("dataManagement.tabs.export") },
  ];

  // ── Handle File Selection ──────────────────────────────────────────────
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setPreviewData(null);
    setImportResult(null);

    // Đọc nhanh header tệp JSON để kiểm tra cờ isEncrypted
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed?.isEncrypted === true) {
        setIsFileEncrypted(true);
      } else {
        setIsFileEncrypted(false);
      }
    } catch {
      setIsFileEncrypted(false);
    }
  };

  // ── Handle Step 1: Analyze File ────────────────────────────────────────
  const handleAnalyzeFile = async () => {
    if (!selectedFile) {
      openSnackbar({ type: "error", text: t("dataManagement.step1.dragDrop") });
      return;
    }

    if (isFileEncrypted && !decryptPassword) {
      openSnackbar({ type: "error", text: t("dataManagement.step1.encryptedNotice") });
      return;
    }

    setIsAnalyzing(true);
    try {
      const preview = await backupService.previewBackup(
        selectedFile,
        isFileEncrypted ? decryptPassword : undefined,
      );
      setPreviewData(preview);

      // Khởi tạo thiết lập phân giải ví mặc định
      const initialResolutions: Record<string, WalletResolution> = {};
      for (const w of preview.wallets) {
        if (w.matchedExistingWalletId) {
          // Gợi ý gộp vào ví hiện tại nếu trùng tên
          initialResolutions[w.id] = {
            oldWalletId: w.id,
            action: "MERGE",
            targetWalletId: w.matchedExistingWalletId,
          };
        } else {
          // Tạo ví mới nếu chưa có
          initialResolutions[w.id] = {
            oldWalletId: w.id,
            action: "CREATE_NEW",
            newWalletName: w.name,
          };
        }
      }
      setWalletResolutions(initialResolutions);

      setCurrentStep(2);
      openSnackbar({ type: "success", text: t("dataManagement.step2.checksum") });
    } catch (error) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, "Lỗi phân tích file sao lưu."),
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // ── Handle Step 4: Execute Import ──────────────────────────────────────
  const handleStartImport = async () => {
    if (!selectedFile || !previewData) return;

    setIsImporting(true);
    setProgressPercent(15);
    setProgressStageText(t("dataManagement.step4.progressSteps.validating"));

    try {
      setTimeout(() => {
        setProgressPercent(40);
        setProgressStageText(t("dataManagement.step4.progressSteps.mapping"));
      }, 400);

      setTimeout(() => {
        setProgressPercent(70);
        setProgressStageText(t("dataManagement.step4.progressSteps.ledger"));
      }, 800);

      const resolutionsList = Object.values(walletResolutions);

      const result = await backupService.importBackup(selectedFile, {
        walletResolutions: resolutionsList,
        balanceMode,
        password: isFileEncrypted ? decryptPassword : undefined,
      });

      setProgressPercent(100);
      setProgressStageText(t("dataManagement.step4.progressSteps.completing"));

      setImportResult(result);

      // Tự động làm mới toàn bộ TanStack Query cache để Dashboard cập nhật
      await queryClient.invalidateQueries();

      openSnackbar({
        type: "success",
        text: t("dataManagement.step4.successTitle"),
      });
    } catch (error) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, "Nạp dữ liệu thất bại."),
      });
      setProgressPercent(0);
    } finally {
      setIsImporting(false);
    }
  };

  // ── Handle Export ──────────────────────────────────────────────────────
  const handleExport = async () => {
    setIsExporting(true);
    try {
      await backupService.exportBackup(
        exportPassword.trim().length >= 6
          ? { password: exportPassword.trim() }
          : undefined,
      );
      openSnackbar({
        type: "success",
        text: t("dataManagement.export.exportSuccess"),
      });
      setExportPassword("");
    } catch (error) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("dataManagement.export.exportFailed")),
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Page className="page">
      <Header title={t("dataManagement.header")} showBackIcon onBackClick={() => navigate(-1)} />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        {/* Real-time Handover Shortcut Banner */}
        <Card
          className="flex items-center justify-between p-3.5 bg-clay-surface border border-clay-primary/20 shadow-clay-card cursor-pointer hover:shadow-clay-hover transition-all active:scale-[0.99]"
          onClick={() => navigate("/account-handover?mode=send")}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-clay-sm bg-clay-primary/15 text-clay-primary shadow-clay-raised">
              <ShieldIcon size={20} />
            </div>
            <div>
              <span className="font-baloo font-bold text-xs sm:text-sm text-clay-primary block">
                {t("handover.bannerTitle") || "Đổi Zalo mới? Chuyển giao qua quét mã QR"}
              </span>
              <span className="text-[11px] text-clay-text-muted block">
                {t("handover.bannerSubtitle") || "Xác thực OTP 2 chiều tức thời, không cần xuất/nhập file thủ công"}
              </span>
            </div>
          </div>
          <span className="text-xs font-bold text-clay-primary underline whitespace-nowrap ml-2">
            {t("handover.btnTryNow") || "Thử ngay →"}
          </span>
        </Card>

        {/* Navigation Tabs */}
        <div className="flex justify-center">
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(tabKey) => setActiveTab(tabKey as TabType)}
          />
        </div>

        {/* ════════════════════ TAB 1: IMPORT & MERGE WIZARD ════════════════════ */}
        {activeTab === "import" && (
          <div className="flex flex-col gap-4">
            {/* Step Indicator */}
            <Card className="p-3 bg-clay-surface shadow-clay-raised">
              <div className="grid grid-cols-4 gap-1 text-center">
                {[1, 2, 3, 4].map((step) => {
                  const isActive = currentStep === step;
                  const isPassed = currentStep > step;
                  return (
                    <div
                      key={step}
                      className={`flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        isActive
                          ? "text-clay-primary font-bold"
                          : isPassed
                          ? "text-clay-income font-medium"
                          : "text-clay-text-muted"
                      }`}
                      onClick={() => {
                        if (isPassed && !isImporting) setCurrentStep(step as StepType);
                      }}
                    >
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-nunito font-extrabold shadow-clay-raised transition-all ${
                          isActive
                            ? "bg-clay-primary text-white scale-110"
                            : isPassed
                            ? "bg-clay-income text-white"
                            : "bg-clay-bg text-clay-text-muted"
                        }`}
                      >
                        {isPassed ? <CheckIcon size={14} /> : step}
                      </div>
                      <span className="text-[10px] sm:text-xs truncate w-full">
                        {step === 1 && t("dataManagement.steps.step1")}
                        {step === 2 && t("dataManagement.steps.step2")}
                        {step === 3 && t("dataManagement.steps.step3")}
                        {step === 4 && t("dataManagement.steps.step4")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* ──────── STEP 1: CHỌN FILE & MẬT KHẨU ──────── */}
            {currentStep === 1 && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div>
                  <h2 className="clay-title-h2 text-clay-primary text-lg">
                    {t("dataManagement.step1.title")}
                  </h2>
                  <p className="clay-caption text-xs mt-1">
                    {t("dataManagement.step1.subtitle")}
                  </p>
                </div>

                {/* File Dropzone / Picker */}
                <label className="border-2 border-dashed border-clay-primary/30 rounded-clay p-6 flex flex-col items-center justify-center gap-2.5 bg-clay-bg/50 hover:bg-clay-bg cursor-pointer transition-all active:scale-[0.99]">
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-12 h-12 rounded-full bg-clay-primary/15 text-clay-primary flex items-center justify-center shadow-clay-raised">
                    <ReportIcon size={24} />
                  </div>
                  <div className="text-center">
                    {selectedFile ? (
                      <div>
                        <span className="font-bold text-sm text-clay-text block">
                          {selectedFile.name}
                        </span>
                        <span className="text-xs text-clay-text-muted">
                          {(selectedFile.size / 1024).toFixed(1)} KB • Bấm để đổi file khác
                        </span>
                      </div>
                    ) : (
                      <div>
                        <span className="font-bold text-sm text-clay-primary block">
                          {t("dataManagement.step1.dragDrop")}
                        </span>
                        <span className="text-xs text-clay-text-muted">
                          Hỗ trợ file FinWise JSON sao lưu
                        </span>
                      </div>
                    )}
                  </div>
                </label>

                {/* Password input if file is encrypted */}
                {isFileEncrypted && (
                  <div className="p-3.5 rounded-clay-sm bg-clay-warning/15 border border-clay-warning/30 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-clay-text font-bold text-xs">
                      <ShieldIcon size={16} className="text-clay-warning" />
                      <span>{t("dataManagement.step1.encryptedNotice")}</span>
                    </div>
                    <div className="relative">
                      <Input
                        type={showDecryptPassword ? "text" : "password"}
                        value={decryptPassword}
                        onChange={(e) => setDecryptPassword(e.target.value)}
                        placeholder={t("dataManagement.step1.passwordPlaceholder")}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDecryptPassword(!showDecryptPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-clay-text-muted hover:text-clay-text"
                      >
                        {showDecryptPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                      </button>
                    </div>
                  </div>
                )}

                <Button
                  variant="primary"
                  fullWidth
                  disabled={!selectedFile || isAnalyzing}
                  onClick={handleAnalyzeFile}
                  className="mt-2"
                >
                  {isAnalyzing
                    ? t("dataManagement.step1.analyzing")
                    : t("dataManagement.step1.analyzeButton")}
                </Button>
              </Card>
            )}

            {/* ──────── STEP 2: PHÂN TÍCH & XEM TRƯỚC (PREVIEW) ──────── */}
            {currentStep === 2 && previewData && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div>
                  <h2 className="clay-title-h2 text-clay-primary text-lg">
                    {t("dataManagement.step2.title")}
                  </h2>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs text-clay-text-muted font-baloo">
                      {t("dataManagement.step2.fileVersion", { version: previewData.fileVersion })}
                    </span>
                    <span className="text-xs text-clay-text-muted">•</span>
                    <span className="text-xs text-clay-text-muted font-baloo">
                      {t("dataManagement.step2.exportedAt", {
                        date: formatDate(previewData.exportedAt, {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }),
                      })}
                    </span>
                  </div>
                </div>

                {/* Account Status Badge */}
                <div
                  className={`p-3.5 rounded-clay-sm border flex items-start gap-2.5 ${
                    previewData.accountStatus === "EMPTY"
                      ? "bg-clay-income/15 border-clay-income/30 text-clay-income"
                      : "bg-clay-warning/15 border-clay-warning/30 text-clay-warning"
                  }`}
                >
                  <div className="p-1 rounded-full bg-white/60 mt-0.5">
                    {previewData.accountStatus === "EMPTY" ? (
                      <CheckIcon size={16} />
                    ) : (
                      <AlertTriangleIcon size={16} />
                    )}
                  </div>
                  <div>
                    <span className="font-bold text-xs sm:text-sm block text-clay-text">
                      {previewData.accountStatus === "EMPTY"
                        ? t("dataManagement.step2.statusEmpty")
                        : t("dataManagement.step2.statusHasData", {
                            wallets: previewData.existingWalletsCount,
                            txs: previewData.existingTransactionsCount,
                          })}
                    </span>
                    <p className="text-[11px] text-clay-text-muted mt-0.5">
                      {previewData.accountStatus === "EMPTY"
                        ? t("dataManagement.step2.statusEmptyDesc")
                        : t("dataManagement.step2.statusHasDataDesc")}
                    </p>
                  </div>
                </div>

                {/* Entity Summary Grid */}
                <div>
                  <span className="text-xs font-bold text-clay-text-muted uppercase tracking-wider block mb-2">
                    {t("dataManagement.step2.summaryTitle")}
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-clay-sm bg-clay-bg shadow-clay-pressed flex flex-col items-center">
                      <span className="text-base font-bold text-clay-primary font-baloo">
                        {previewData.summary.walletsCount}
                      </span>
                      <span className="text-[11px] text-clay-text-muted">
                        {t("dataManagement.step2.wallets")}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-clay-sm bg-clay-bg shadow-clay-pressed flex flex-col items-center">
                      <span className="text-base font-bold text-clay-primary font-baloo">
                        {previewData.summary.categoriesCount}
                      </span>
                      <span className="text-[11px] text-clay-text-muted">
                        {t("dataManagement.step2.categories")}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-clay-sm bg-clay-bg shadow-clay-pressed flex flex-col items-center">
                      <span className="text-base font-bold text-clay-primary font-baloo">
                        {previewData.summary.transactionsCount}
                      </span>
                      <span className="text-[11px] text-clay-text-muted">
                        {t("dataManagement.step2.transactions")}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-clay-sm bg-clay-bg shadow-clay-pressed flex flex-col items-center">
                      <span className="text-base font-bold text-clay-primary font-baloo">
                        {previewData.summary.transfersCount}
                      </span>
                      <span className="text-[11px] text-clay-text-muted">
                        {t("dataManagement.step2.transfers")}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-clay-sm bg-clay-bg shadow-clay-pressed flex flex-col items-center">
                      <span className="text-base font-bold text-clay-primary font-baloo">
                        {previewData.summary.budgetsCount}
                      </span>
                      <span className="text-[11px] text-clay-text-muted">
                        {t("dataManagement.step2.budgets")}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-clay-sm bg-clay-bg shadow-clay-pressed flex flex-col items-center">
                      <span className="text-base font-bold text-clay-primary font-baloo">
                        {previewData.summary.savingGoalsCount}
                      </span>
                      <span className="text-[11px] text-clay-text-muted">
                        {t("dataManagement.step2.savingGoals")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Duplicates Notice */}
                {previewData.potentialDuplicatesCount > 0 && (
                  <div className="p-2.5 rounded-clay-sm bg-clay-info/10 border border-clay-info/30 flex items-center gap-2 text-xs text-clay-text">
                    <ClockIcon size={16} className="text-clay-info shrink-0" />
                    <span>
                      {t("dataManagement.step2.duplicatesNotice", {
                        count: previewData.potentialDuplicatesCount,
                      })}
                    </span>
                  </div>
                )}

                <div className="flex gap-2.5 mt-2">
                  <Button
                    variant="secondary"
                    className="w-1/3"
                    onClick={() => setCurrentStep(1)}
                  >
                    Quay lại
                  </Button>
                  <Button
                    variant="primary"
                    className="flex-1"
                    onClick={() => setCurrentStep(3)}
                  >
                    {t("dataManagement.step2.continueButton")}
                  </Button>
                </div>
              </Card>
            )}

            {/* ──────── STEP 3: XỬ LÝ XUNG ĐỘT (CONFLICT RESOLUTION) ──────── */}
            {currentStep === 3 && previewData && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div>
                  <h2 className="clay-title-h2 text-clay-primary text-lg">
                    {t("dataManagement.step3.title")}
                  </h2>
                </div>

                {/* 1. Xung đột Ví tiền */}
                <div className="space-y-3">
                  <div className="border-b border-clay-text/10 pb-1.5">
                    <h3 className="font-baloo font-bold text-sm text-clay-text">
                      {t("dataManagement.step3.walletSection")}
                    </h3>
                    <p className="text-xs text-clay-text-muted">
                      {t("dataManagement.step3.walletSectionDesc")}
                    </p>
                  </div>

                  {previewData.wallets.map((w) => {
                    const res = walletResolutions[w.id] || {
                      oldWalletId: w.id,
                      action: "CREATE_NEW",
                      newWalletName: w.name,
                    };
                    return (
                      <div
                        key={w.id}
                        className="p-3 rounded-clay-sm bg-clay-bg/70 border border-clay-text/5 flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-clay-text">{w.name}</span>
                            <Badge type="info">
                              {parseFloat(w.balance).toLocaleString("vi-VN")} {w.currency}
                            </Badge>
                          </div>
                        </div>

                        {/* Options: Gộp vs Tạo mới */}
                        <div className="flex flex-col gap-2 text-xs">
                          {previewData.existingWallets.length > 0 && (
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                name={`wallet-action-${w.id}`}
                                checked={res.action === "MERGE"}
                                onChange={() => {
                                  setWalletResolutions((prev) => ({
                                    ...prev,
                                    [w.id]: {
                                      oldWalletId: w.id,
                                      action: "MERGE",
                                      targetWalletId:
                                        res.targetWalletId ||
                                        w.matchedExistingWalletId ||
                                        previewData.existingWallets[0].id,
                                    },
                                  }));
                                }}
                                className="accent-clay-primary"
                              />
                              <span className="font-semibold text-clay-text">
                                {t("dataManagement.step3.mergeInto")}
                              </span>
                            </label>
                          )}

                          {res.action === "MERGE" && (
                            <select
                              value={res.targetWalletId}
                              onChange={(e) => {
                                const targetId = e.target.value;
                                setWalletResolutions((prev) => ({
                                  ...prev,
                                  [w.id]: {
                                    ...prev[w.id],
                                    targetWalletId: targetId,
                                  },
                                }));
                              }}
                              className="w-full p-2 text-xs rounded-clay-sm bg-clay-surface border border-clay-text/15 text-clay-text focus:outline-none focus:border-clay-primary"
                            >
                              {previewData.existingWallets.map((ew) => (
                                <option key={ew.id} value={ew.id}>
                                  {ew.name} (Hiện có: {parseFloat(ew.balance).toLocaleString("vi-VN")}{" "}
                                  {ew.currency})
                                </option>
                              ))}
                            </select>
                          )}

                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name={`wallet-action-${w.id}`}
                              checked={res.action === "CREATE_NEW"}
                              onChange={() => {
                                setWalletResolutions((prev) => ({
                                  ...prev,
                                  [w.id]: {
                                    oldWalletId: w.id,
                                    action: "CREATE_NEW",
                                    newWalletName: res.newWalletName || w.name,
                                  },
                                }));
                              }}
                              className="accent-clay-primary"
                            />
                            <span className="font-semibold text-clay-text">
                              {t("dataManagement.step3.createNew")}
                            </span>
                          </label>

                          {res.action === "CREATE_NEW" && (
                            <Input
                              value={res.newWalletName || w.name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setWalletResolutions((prev) => ({
                                  ...prev,
                                  [w.id]: {
                                    ...prev[w.id],
                                    newWalletName: val,
                                  },
                                }));
                              }}
                              placeholder={t("dataManagement.step3.newWalletName")}
                              className="text-xs py-1.5"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 2. Cơ chế xử lý số dư */}
                <div className="space-y-2.5">
                  <div className="border-b border-clay-text/10 pb-1.5">
                    <h3 className="font-baloo font-bold text-sm text-clay-text">
                      {t("dataManagement.step3.balanceSection")}
                    </h3>
                    <p className="text-xs text-clay-text-muted">
                      {t("dataManagement.step3.balanceSectionDesc")}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label
                      className={`p-3 rounded-clay-sm border cursor-pointer transition-all flex flex-col gap-1 ${
                        balanceMode === "ACCUMULATE"
                          ? "bg-clay-primary/10 border-clay-primary shadow-clay-hover"
                          : "bg-clay-bg/50 border-clay-text/10"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="balance-mode"
                          checked={balanceMode === "ACCUMULATE"}
                          onChange={() => setBalanceMode("ACCUMULATE")}
                          className="accent-clay-primary"
                        />
                        <span className="font-bold text-xs text-clay-text">
                          {t("dataManagement.step3.balanceAccumulate")}
                        </span>
                      </div>
                      <p className="text-[11px] text-clay-text-muted pl-5">
                        {t("dataManagement.step3.balanceAccumulateDesc")}
                      </p>
                    </label>

                    <label
                      className={`p-3 rounded-clay-sm border cursor-pointer transition-all flex flex-col gap-1 ${
                        balanceMode === "MAINTAIN_CURRENT"
                          ? "bg-clay-primary/10 border-clay-primary shadow-clay-hover"
                          : "bg-clay-bg/50 border-clay-text/10"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="balance-mode"
                          checked={balanceMode === "MAINTAIN_CURRENT"}
                          onChange={() => setBalanceMode("MAINTAIN_CURRENT")}
                          className="accent-clay-primary"
                        />
                        <span className="font-bold text-xs text-clay-text">
                          {t("dataManagement.step3.balanceMaintain")}
                        </span>
                      </div>
                      <p className="text-[11px] text-clay-text-muted pl-5">
                        {t("dataManagement.step3.balanceMaintainDesc")}
                      </p>
                    </label>
                  </div>
                </div>

                {/* 3. Tự động ánh xạ danh mục */}
                <div className="space-y-2">
                  <div className="border-b border-clay-text/10 pb-1.5">
                    <h3 className="font-baloo font-bold text-sm text-clay-text">
                      {t("dataManagement.step3.categorySection")}
                    </h3>
                  </div>

                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {previewData.categoriesMatching.map((cat) => (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between text-xs p-2 rounded-clay-sm bg-clay-bg/60 border border-clay-text/5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-clay-text">{cat.name}</span>
                          <span className="text-[10px] text-clay-text-muted">
                            ({cat.type === "INCOME" ? "Thu nhập" : "Chi tiêu"})
                          </span>
                        </div>
                        {cat.isNew ? (
                          <Badge type="income" className="text-[10px] py-0.5">
                            {t("dataManagement.step3.categoryCreated")}
                          </Badge>
                        ) : (
                          <Badge type="info" className="text-[10px] py-0.5">
                            {t("dataManagement.step3.categoryAutoMerged")}
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2.5 mt-2">
                  <Button
                    variant="secondary"
                    className="w-1/3"
                    onClick={() => setCurrentStep(2)}
                  >
                    Quay lại
                  </Button>
                  <Button
                    variant="primary"
                    className="flex-1"
                    onClick={() => setCurrentStep(4)}
                  >
                    {t("dataManagement.step3.confirmButton")}
                  </Button>
                </div>
              </Card>
            )}

            {/* ──────── STEP 4: XÁC NHẬN & TIẾN HÀNH (EXECUTION) ──────── */}
            {currentStep === 4 && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div>
                  <h2 className="clay-title-h2 text-clay-primary text-lg">
                    {t("dataManagement.step4.title")}
                  </h2>
                </div>

                {!importResult ? (
                  <>
                    {/* Safety Alert */}
                    <div className="p-3.5 rounded-clay-sm bg-clay-info/10 border border-clay-info/30 flex items-start gap-2.5">
                      <ShieldIcon size={20} className="text-clay-info shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-xs text-clay-text block">
                          {t("dataManagement.step4.warningTitle")}
                        </span>
                        <p className="text-[11px] text-clay-text-muted mt-0.5">
                          {t("dataManagement.step4.warningDesc")}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar (if importing) */}
                    {isImporting && (
                      <div className="flex flex-col gap-2 py-3">
                        <div className="flex justify-between text-xs font-bold text-clay-text font-nunito">
                          <span>{progressStageText}</span>
                          <span>{progressPercent}%</span>
                        </div>
                        <ProgressBar value={progressPercent} type="primary" height="h-3" />
                      </div>
                    )}

                    <div className="flex gap-2.5 mt-2">
                      <Button
                        variant="secondary"
                        className="w-1/3"
                        disabled={isImporting}
                        onClick={() => setCurrentStep(3)}
                      >
                        Quay lại
                      </Button>
                      <Button
                        variant="primary"
                        className="flex-1"
                        disabled={isImporting}
                        onClick={handleStartImport}
                      >
                        {isImporting
                          ? t("dataManagement.step4.processing")
                          : t("dataManagement.step4.startButton")}
                      </Button>
                    </div>
                  </>
                ) : (
                  /* Success Summary Card */
                  <div className="flex flex-col gap-4 py-2">
                    <div className="flex flex-col items-center justify-center text-center gap-2">
                      <div className="w-14 h-14 rounded-full bg-clay-income/20 text-clay-income flex items-center justify-center shadow-clay-raised">
                        <CheckIcon size={28} />
                      </div>
                      <h3 className="font-baloo font-bold text-base text-clay-income">
                        {t("dataManagement.step4.successTitle")}
                      </h3>
                      <p className="clay-caption text-xs max-w-xs">
                        {t("dataManagement.step4.successDesc")}
                      </p>
                    </div>

                    {/* Result breakdown */}
                    <div className="p-3.5 rounded-clay bg-clay-bg shadow-clay-pressed flex flex-col gap-2 text-xs">
                      <span className="font-bold text-clay-text block border-b border-clay-text/10 pb-1">
                        {t("dataManagement.step4.resultTitle")}
                      </span>

                      <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 text-[11px] pt-1">
                        <div className="flex justify-between">
                          <span className="text-clay-text-muted">Ví đã nạp:</span>
                          <span className="font-bold text-clay-primary">
                            {importResult.importedCount.wallets}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-clay-text-muted">Danh mục:</span>
                          <span className="font-bold text-clay-primary">
                            {importResult.importedCount.categories}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-clay-text-muted">Giao dịch đã nạp:</span>
                          <span className="font-bold text-clay-primary">
                            {importResult.importedCount.transactions}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-clay-text-muted">Giao dịch trùng đã bỏ qua:</span>
                          <span className="font-bold text-clay-warning">
                            {importResult.skippedDuplicates.transactions}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-clay-text-muted">Chuyển tiền:</span>
                          <span className="font-bold text-clay-primary">
                            {importResult.importedCount.transfers}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-clay-text-muted">Ngân sách:</span>
                          <span className="font-bold text-clay-primary">
                            {importResult.importedCount.budgets}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-clay-text-muted">Mục tiêu tiết kiệm:</span>
                          <span className="font-bold text-clay-primary">
                            {importResult.importedCount.savingGoals}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-2">
                      <Button
                        variant="secondary"
                        fullWidth
                        onClick={() => navigate("/transactions")}
                      >
                        {t("dataManagement.step4.transactionsButton")}
                      </Button>
                      <Button
                        variant="primary"
                        fullWidth
                        onClick={() => navigate("/")}
                      >
                        {t("dataManagement.step4.homeButton")}
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            )}
          </div>
        )}

        {/* ════════════════════ TAB 2: EXPORT BACKUP ════════════════════ */}
        {activeTab === "export" && (
          <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
            <div>
              <h2 className="clay-title-h2 text-clay-primary text-lg">
                {t("dataManagement.export.title")}
              </h2>
              <p className="clay-caption text-xs mt-1">
                {t("dataManagement.export.subtitle")}
              </p>
            </div>

            <div className="p-4 rounded-clay bg-clay-bg/60 border border-clay-text/5 flex flex-col gap-3">
              <div>
                <label className="block text-xs font-bold text-clay-text mb-1">
                  {t("dataManagement.export.passwordLabel")}
                </label>
                <div className="relative">
                  <Input
                    type={showExportPassword ? "text" : "password"}
                    value={exportPassword}
                    onChange={(e) => setExportPassword(e.target.value)}
                    placeholder={t("dataManagement.export.passwordPlaceholder")}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowExportPassword(!showExportPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-clay-text-muted hover:text-clay-text"
                  >
                    {showExportPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                  </button>
                </div>
                <p className="text-[11px] text-clay-text-muted mt-1.5">
                  {t("dataManagement.export.passwordHint")}
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              fullWidth
              disabled={isExporting}
              onClick={handleExport}
              className="mt-2"
            >
              {isExporting
                ? t("dataManagement.export.exporting")
                : t("dataManagement.export.exportButton")}
            </Button>
          </Card>
        )}
      </main>
    </Page>
  );
};

export default DataManagementPage;
