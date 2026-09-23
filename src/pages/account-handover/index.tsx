import React, { useEffect, useState, useRef } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useQueryClient } from "@tanstack/react-query";
import { scanQRCode } from "zmp-sdk/apis";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import {
  AlertTriangleIcon,
  CameraIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  IconGradients,
  LockIcon,
  RefreshIcon,
  ShieldIcon,
  UserIcon,
  WalletIcon,
  TransactionIcon,
  TransferIcon,
  BudgetIcon,
  SavingGoalIcon,
  MailIcon,
} from "@/components/ui/icons";
import { useAuthStore } from "@/stores/auth-store";
import { handoverService } from "@/services/handover.service";
import {
  HandoverStatus,
  InitiateHandoverResponse,
  TransferredRecordCounts,
} from "@/types/handover";
import { useI18n } from "@/i18n";
import { copyToClipboard } from "@/lib/clipboard";
import { getErrorMessage } from "@/lib/error-message";

type TabMode = "send" | "receive";

export const AccountHandoverPage: React.FC = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const { clearAuth } = useAuthStore();

  // Read URL query parameter for default mode
  const urlParams = new URLSearchParams(window.location.search);
  const initialMode: TabMode = urlParams.get("mode") === "receive" ? "receive" : "send";

  const [activeTab, setActiveTab] = useState<TabMode>(initialMode);

  // ── Sender (Máy A - Zalo Cũ) State ──────────────────────────────────────
  const [initiateData, setInitiateData] = useState<InitiateHandoverResponse | null>(null);
  const [senderStatus, setSenderStatus] = useState<HandoverStatus | "IDLE">("IDLE");
  const [targetUserName, setTargetUserName] = useState<string>("");
  const [otpPrompt, setOtpPrompt] = useState<string>("");
  const [otpDevCode, setOtpDevCode] = useState<string>("");
  const [maskedEmail, setMaskedEmail] = useState<string>("");
  const [otpInput, setOtpInput] = useState<string>("");
  const [senderTimeLeft, setSenderTimeLeft] = useState<number>(900);
  const [isInitiating, setIsInitiating] = useState<boolean>(false);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [senderCompletedRecords, setSenderCompletedRecords] =
    useState<TransferredRecordCounts | null>(null);

  // ── Receiver (Máy B - Zalo Mới) State ──────────────────────────────────
  const [receiverPinInput, setReceiverPinInput] = useState<string>("");
  const [receiverHandoverToken, setReceiverHandoverToken] = useState<string>("");
  const [receiverStatus, setReceiverStatus] = useState<HandoverStatus | "IDLE">("IDLE");
  const [connectedSourceName, setConnectedSourceName] = useState<string>("");
  const [isClaiming, setIsClaiming] = useState<boolean>(false);
  const [receiverSummary, setReceiverSummary] = useState<TransferredRecordCounts | null>(null);

  // Timer Ref for Countdown
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Step Calculation for Sender Wizard (1 to 4)
  const senderCurrentStep: number = (() => {
    switch (senderStatus) {
      case "PENDING_CLAIM":
        return 2;
      case "CLAIMED":
        return 3;
      case "COMPLETED":
        return 4;
      case "IDLE":
      case "EXPIRED":
      default:
        return 1;
    }
  })();

  // Step Calculation for Receiver Wizard (1 to 3)
  const receiverCurrentStep: number = (() => {
    switch (receiverStatus) {
      case "CLAIMED":
        return 2;
      case "COMPLETED":
        return 3;
      case "IDLE":
      default:
        return 1;
    }
  })();

  // ── SENDER ACTIONS ─────────────────────────────────────────────────────

  // 1. Máy A khởi tạo phiên chuyển giao
  const handleInitiateHandover = async () => {
    try {
      setIsInitiating(true);
      const res = await handoverService.initiate();
      setInitiateData(res);
      setSenderStatus("PENDING_CLAIM");
      setSenderTimeLeft(res.expiresIn || 900);
      openSnackbar({
        type: "success",
        text: t("handover.initiateSuccess") || "Đã tạo mã chuyển giao thành công",
      });
    } catch (err) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(err, "Không thể tạo mã chuyển giao"),
      });
    } finally {
      setIsInitiating(false);
    }
  };

  // 2. Countdown timer cho Máy A
  useEffect(() => {
    if (senderStatus === "PENDING_CLAIM" || senderStatus === "CLAIMED") {
      timerRef.current = setInterval(() => {
        setSenderTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setSenderStatus("EXPIRED");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [senderStatus]);

  // 3. Polling trạng thái cho Máy A
  useEffect(() => {
    let pollInterval: ReturnType<typeof setInterval> | null = null;

    if (senderStatus === "PENDING_CLAIM" || senderStatus === "CLAIMED") {
      pollInterval = setInterval(async () => {
        try {
          const statusRes = await handoverService.getStatus();
          if (statusRes.status === "CLAIMED") {
            setSenderStatus("CLAIMED");
            if (statusRes.targetUserName) setTargetUserName(statusRes.targetUserName);
            if (statusRes.otpPrompt) setOtpPrompt(statusRes.otpPrompt);
            if (statusRes.otpCodeDev) setOtpDevCode(statusRes.otpCodeDev);
            if (statusRes.sourceUserEmailMasked) setMaskedEmail(statusRes.sourceUserEmailMasked);
          } else if (statusRes.status === "EXPIRED") {
            setSenderStatus("EXPIRED");
          }
        } catch (err: any) {
          if (err?.response?.status === 404) {
            setSenderStatus("EXPIRED");
          }
        }
      }, 2500);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [senderStatus]);

  // 4. Máy A xác nhận mã OTP để ký chuyển giao
  const handleConfirmOtp = async () => {
    if (!initiateData?.handoverToken || !otpInput.trim()) {
      openSnackbar({
        type: "warning",
        text: t("handover.otpRequired") || "Vui lòng nhập mã OTP gồm 6 chữ số",
      });
      return;
    }

    try {
      setIsConfirming(true);
      const res = await handoverService.confirm({
        handoverToken: initiateData.handoverToken,
        otp: otpInput.trim(),
      });

      setSenderStatus("COMPLETED");
      setSenderCompletedRecords(res.transferredRecords);

      // Đăng xuất và dọn dẹp auth store
      clearAuth();

      openSnackbar({
        type: "success",
        text: t("handover.confirmSuccess") || "Chuyển giao quyền sở hữu thành công!",
      });
    } catch (err) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(err, "Không thể xác nhận chuyển giao"),
      });
    } finally {
      setIsConfirming(false);
    }
  };

  // 5. Hủy phiên chuyển giao
  const handleCancelHandover = async () => {
    try {
      await handoverService.cancel(initiateData?.handoverToken);
      setSenderStatus("IDLE");
      setInitiateData(null);
      setOtpInput("");
      setMaskedEmail("");
      openSnackbar({
        type: "info",
        text: t("handover.cancelled") || "Đã hủy phiên chuyển giao",
      });
    } catch (err) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(err, "Không thể hủy phiên chuyển giao"),
      });
    }
  };

  // ── RECEIVER ACTIONS ───────────────────────────────────────────────────

  // 1. Quét mã QR bằng Camera Zalo
  const handleScanQRCode = async () => {
    try {
      const scanResult = await scanQRCode({});
      const scannedContent = (scanResult as any)?.content || (scanResult as any)?.data || "";

      if (!scannedContent) {
        openSnackbar({
          type: "warning",
          text: t("handover.qrEmpty") || "Không nhận diện được nội dung mã QR",
        });
        return;
      }

      let token = "";
      let sig = "";

      if (scannedContent.includes("token=")) {
        const parsedUrl = new URL(scannedContent.replace("finwise://", "https://finwise.local/"));
        token = parsedUrl.searchParams.get("token") || "";
        sig = parsedUrl.searchParams.get("sig") || "";
      } else {
        token = scannedContent;
      }

      if (!token) {
        openSnackbar({
          type: "error",
          text: t("handover.qrInvalid") || "Mã QR không đúng định dạng FinWise",
        });
        return;
      }

      await executeClaim({ handoverToken: token, signature: sig });
    } catch (err) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(err, "Không thể mở camera quét mã QR"),
      });
    }
  };

  // 2. Nhập mã PIN 6 số thủ công
  const handleClaimByPin = async () => {
    if (!receiverPinInput.trim() || receiverPinInput.trim().length !== 6) {
      openSnackbar({
        type: "warning",
        text: t("handover.pinRequired") || "Vui lòng nhập đúng 6 chữ số mã PIN",
      });
      return;
    }
    await executeClaim({ pinCode: receiverPinInput.trim() });
  };

  // 3. Thực thi Claim
  const executeClaim = async (payload: {
    handoverToken?: string;
    signature?: string;
    pinCode?: string;
  }) => {
    try {
      setIsClaiming(true);
      const res = await handoverService.claim(payload);
      setReceiverHandoverToken(res.handoverToken);
      setConnectedSourceName(res.sourceUserName);
      setReceiverStatus("CLAIMED");

      openSnackbar({
        type: "success",
        text: t("handover.claimSuccess") || "Đã kết nối với tài khoản cũ. Đang chờ xác thực OTP...",
      });
    } catch (err) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(err, "Không thể kết nối với tài khoản cũ"),
      });
    } finally {
      setIsClaiming(false);
    }
  };

  // 4. Polling kết quả hoàn tất cho Máy B
  useEffect(() => {
    let pollInterval: ReturnType<typeof setInterval> | null = null;

    if (receiverStatus === "CLAIMED" && receiverHandoverToken) {
      pollInterval = setInterval(async () => {
        try {
          const res = await handoverService.getResult(receiverHandoverToken);
          if (res.status === "COMPLETED") {
            setReceiverStatus("COMPLETED");
            if (res.transferredRecords) setReceiverSummary(res.transferredRecords);
            // Invalidate React Query để cập nhật ngay dashboard
            queryClient.invalidateQueries();
          }
        } catch {
          // Bỏ qua lỗi polling tạm thời
        }
      }, 2500);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [receiverStatus, receiverHandoverToken, queryClient]);

  // Helper format giây thành MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Copy PIN helper
  const handleCopyPin = (pin: string) => {
    copyToClipboard(pin);
    openSnackbar({
      type: "success",
      text: t("handover.pinCopied") || "Đã sao chép mã PIN vào bộ nhớ tạm",
    });
  };

  const tabs = [
    { key: "send", label: t("handover.tabSend") || "Bên Chuyển (Máy Cũ)" },
    { key: "receive", label: t("handover.tabReceive") || "Bên Nhận (Máy Mới)" },
  ];

  return (
    <Page className="page">
      <Header
        title={t("handover.header") || "Chuyển Giao Quyền Sở Hữu"}
        showBackIcon
        onBackClick={() => navigate(-1)}
      />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12 font-nunito">
        {/* Navigation Tabs */}
        <div className="flex justify-center">
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(tabKey) => setActiveTab(tabKey as TabMode)}
          />
        </div>

        {/* ═════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: SENDER (BÊN CHUYỂN - ZALO CŨ)                              */}
        {/* ═════════════════════════════════════════════════════════════════ */}
        {activeTab === "send" && (
          <div className="flex flex-col gap-4">
            {/* Step Indicator Card */}
            <Card className="p-3 bg-clay-surface shadow-clay-raised">
              <div className="grid grid-cols-4 gap-1 text-center">
                {[
                  { step: 1, label: t("handover.steps.send1") || "Khởi tạo" },
                  { step: 2, label: t("handover.steps.send2") || "Quét & PIN" },
                  { step: 3, label: t("handover.steps.send3") || "Duyệt OTP" },
                  { step: 4, label: t("handover.steps.send4") || "Hoàn tất" },
                ].map(({ step, label }) => {
                  const isActive = senderCurrentStep === step;
                  const isPassed = senderCurrentStep > step;
                  return (
                    <div
                      key={step}
                      className={`flex flex-col items-center gap-1 transition-all ${
                        isActive
                          ? "text-clay-primary font-bold"
                          : isPassed
                          ? "text-clay-income font-medium"
                          : "text-clay-text-muted"
                      }`}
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
                      <span className="text-[10px] sm:text-xs truncate w-full">{label}</span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* ──────── STEP 1: CHƯA TẠO PHIÊN (IDLE) ──────── */}
            {senderStatus === "IDLE" && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div>
                  <h2 className="clay-title-h2 text-clay-primary text-lg">
                    {t("handover.warningTitle") || "Cảnh Báo Quan Trọng"}
                  </h2>
                  <p className="clay-caption text-xs mt-1">
                    {t("handover.warningSubtitle") || "Chuyển giao quyền sở hữu sổ cái tài chính"}
                  </p>
                </div>

                {/* Important Warning Notice */}
                <div className="p-3.5 rounded-clay-sm bg-clay-warning/15 border border-clay-warning/30 flex items-start gap-2.5">
                  <div className="p-1.5 rounded-full bg-white/70 text-clay-warning mt-0.5 shadow-clay-raised shrink-0">
                    <AlertTriangleIcon size={18} />
                  </div>
                  <div className="flex flex-col gap-1 text-xs">
                    <span className="font-bold text-clay-text text-xs sm:text-sm">
                      {t("handover.warningNotice1") || "Lưu ý trước khi tiếp tục:"}
                    </span>
                    <ul className="space-y-1 text-clay-text/85 list-disc pl-4 mt-0.5 text-[11px] sm:text-xs">
                      <li>
                        {t("handover.warningNotice2") ||
                          "Toàn bộ ví tiền, lịch sử thu chi, ngân sách, mục tiêu sẽ được chuyển vĩnh viễn sang tài khoản Zalo mới."}
                      </li>
                      <li>
                        {t("handover.warningNotice3") ||
                          "Tài khoản hiện tại sẽ tự động đăng xuất và bị khóa an toàn."}
                      </li>
                      <li>
                        {t("handover.warningNotice4") ||
                          "Mã QR và mã PIN sẽ tự động hết hạn sau 15 phút."}
                      </li>
                      <li>
                        {t("handover.warningNoticeEmail") ||
                          "Tài khoản cần có liên kết Email để nhận mã xác thực OTP ký duyệt chuyển giao."}
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Security Badge Highlight */}
                <div className="p-3.5 rounded-clay-sm bg-clay-bg/70 border border-clay-text/5 flex items-center gap-3">
                  <div className="p-2 rounded-clay-sm bg-clay-primary/15 text-clay-primary shadow-clay-raised shrink-0">
                    <ShieldIcon size={20} />
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-clay-text block">
                      {t("handover.securityTitle") || "Bảo mật mã hóa HMAC-SHA256 & OTP 2 chiều"}
                    </span>
                    <span className="text-[11px] text-clay-text-muted block mt-0.5">
                      {t("handover.securitySubtitle") ||
                        "Toàn bộ dữ liệu được di chuyển nguyên vẹn trong một giao dịch cơ sở dữ liệu an toàn."}
                    </span>
                  </div>
                </div>

                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleInitiateHandover}
                  disabled={isInitiating}
                  className="mt-2"
                >
                  {isInitiating
                    ? t("common.processing") || "Đang xử lý..."
                    : t("handover.btnInitiate") || "Tạo Mã Chuyển Giao Quyền Sở Hữu"}
                </Button>
              </Card>
            )}

            {/* ──────── STEP 2: ĐANG CHỜ QUÉT MÃ & NHẬP PIN (PENDING_CLAIM) ──────── */}
            {senderStatus === "PENDING_CLAIM" && initiateData && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="clay-title-h2 text-clay-primary text-lg">
                      {t("handover.senderStep2Title") || "Quét mã hoặc Nhập PIN"}
                    </h2>
                    <p className="clay-caption text-xs mt-0.5">
                      {t("handover.senderStep2Subtitle") ||
                        "Dùng máy mới mở Zalo để kết nối với phiên này"}
                    </p>
                  </div>
                  {/* Countdown Timer Badge */}
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-clay-sm bg-clay-bg shadow-clay-pressed border border-clay-text/10 shrink-0">
                    <ClockIcon size={16} className="text-clay-warning animate-pulse" />
                    <span className="font-baloo font-bold text-sm text-clay-text">
                      {formatTime(senderTimeLeft)}
                    </span>
                  </div>
                </div>

                {/* QR Code Presentation */}
                <div className="flex flex-col items-center justify-center p-4 bg-clay-bg/50 rounded-clay border border-clay-text/10">
                  <span className="text-xs text-clay-text-muted mb-3 font-semibold text-center">
                    {t("handover.scanInstructions") ||
                      "Mở camera Zalo trên máy mới để quét mã này:"}
                  </span>

                  {initiateData.qrDataUrl ? (
                    <div className="p-3.5 bg-white rounded-clay border-2 border-clay-primary/20 shadow-clay-raised transition-all hover:scale-[1.01]">
                      <img
                        src={initiateData.qrDataUrl}
                        alt="QR Code Handover"
                        className="w-52 h-52 sm:w-56 sm:h-56 object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-52 h-52 flex items-center justify-center bg-clay-surface rounded-clay shadow-clay-pressed">
                      <RefreshIcon size={32} className="animate-spin text-clay-primary" />
                    </div>
                  )}
                </div>

                {/* 6-Digit PIN Display */}
                <div className="flex flex-col items-center gap-2">
                  <span className="text-xs text-clay-text-muted font-semibold">
                    {t("handover.orEnterPin") || "Hoặc nhập thủ công mã PIN 6 số:"}
                  </span>
                  <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                    {initiateData.pinCode.split("").map((digit, idx) => (
                      <div
                        key={idx}
                        className="w-9 h-11 sm:w-11 sm:h-14 flex items-center justify-center font-baloo text-xl sm:text-2xl font-bold bg-clay-surface text-clay-primary border border-clay-primary/25 rounded-clay-sm shadow-clay-raised select-all"
                      >
                        {digit}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyPin(initiateData.pinCode)}
                    className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-clay-sm bg-clay-bg text-clay-primary hover:text-clay-primary-dark font-baloo font-bold text-xs shadow-clay-raised active:shadow-clay-pressed transition-all"
                  >
                    <CopyIcon size={14} />
                    <span>{t("handover.copyPin") || "Sao chép mã PIN"}</span>
                  </button>
                </div>

                {/* Cancel Handover Button */}
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={handleCancelHandover}
                  className="mt-2 text-clay-expense text-xs sm:text-sm font-semibold"
                >
                  {t("handover.cancelTransfer") || "Hủy Phiên Chuyển Giao"}
                </Button>
              </Card>
            )}

            {/* ──────── STEP 3: MÁY B ĐÃ KẾT NỐI -> DUYỆT OTP (CLAIMED) ──────── */}
            {senderStatus === "CLAIMED" && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div>
                  <h2 className="clay-title-h2 text-clay-primary text-lg">
                    {t("handover.senderStep3Title") || "Xác Thực Chuyển Giao"}
                  </h2>
                  <p className="clay-caption text-xs mt-0.5">
                    {t("handover.senderStep3Subtitle") ||
                      "Ký duyệt lệnh bàn giao quyền sở hữu sổ cái"}
                  </p>
                </div>

                {/* Target Device Connected Notification */}
                <div className="p-3.5 rounded-clay-sm bg-clay-primary/10 border border-clay-primary/25 flex items-center gap-3">
                  <div className="p-2.5 rounded-clay-sm bg-clay-primary/20 text-clay-primary shadow-clay-raised shrink-0">
                    <UserIcon size={24} />
                  </div>
                  <div>
                    <span className="text-xs text-clay-text-muted block">
                      {t("handover.targetConnected") || "Tài Khoản Mới Đã Kết Nối!"}
                    </span>
                    <span className="font-baloo font-bold text-sm sm:text-base text-clay-text block">
                      {targetUserName || "Người dùng Zalo mới"}
                    </span>
                  </div>
                </div>

                {/* Mutual OTP Notice */}
                <div className="p-3.5 rounded-clay-sm bg-clay-bg/70 border border-clay-text/10 flex items-start gap-2.5">
                  <ShieldIcon size={18} className="text-clay-primary shrink-0 mt-0.5" />
                  <div className="text-xs text-clay-text leading-relaxed">
                    <span className="font-bold text-clay-primary block mb-0.5">
                      {t("handover.otpAuthNotice") || "Xác thực bảo mật 2 chiều:"}
                    </span>
                    <span>
                      {otpPrompt ||
                        "Vui lòng nhập mã OTP gồm 6 chữ số để ký duyệt lệnh chuyển giao quyền sở hữu."}
                    </span>
                  </div>
                </div>

                {/* Email Sent Banner (Production / Real Flow) */}
                {maskedEmail && (
                  <div className="p-3.5 rounded-clay-sm bg-clay-income/10 border border-clay-income/25 flex items-start gap-2.5">
                    <MailIcon size={18} className="text-clay-income-dark shrink-0 mt-0.5" />
                    <div className="text-xs text-clay-text leading-relaxed">
                      <span className="font-bold text-clay-income-dark block">
                        {t("handover.otpEmailSentTitle") || "Đã gửi mã OTP qua Email"}
                      </span>
                      <span>
                        {t("handover.otpEmailSentDesc") || "Kiểm tra hộp thư đến (hoặc hòm thư Rác/Spam) của:"}{" "}
                        <strong className="text-clay-primary font-bold">{maskedEmail}</strong>
                      </span>
                    </div>
                  </div>
                )}

                {/* Sandbox / Dev OTP Code Notice (if present) */}
                {otpDevCode && (
                  <div className="p-2.5 rounded-clay-sm bg-clay-income/15 border border-clay-income/30 text-center">
                    <span className="text-xs text-clay-income font-bold">
                      {t("handover.otpDevLabel") || "Mã OTP xác nhận (Sandbox):"}{" "}
                      <span className="font-baloo text-base tracking-widest">{otpDevCode}</span>
                    </span>
                  </div>
                )}

                {/* OTP Input Field */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-clay-text px-1">
                    {t("handover.otpInputLabel") || "Mã xác thực OTP (6 chữ số)"}
                  </label>
                  <Input
                    placeholder="123456"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                    className="font-baloo text-center tracking-widest text-xl font-bold text-clay-primary"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2.5 mt-2">
                  <Button
                    variant="secondary"
                    className="w-1/3 text-xs"
                    disabled={isConfirming}
                    onClick={handleCancelHandover}
                  >
                    {t("handover.rejectTransfer") || "Từ chối & Hủy bỏ"}
                  </Button>
                  <Button
                    variant="primary"
                    className="flex-1 text-xs sm:text-sm"
                    disabled={isConfirming || otpInput.trim().length !== 6}
                    onClick={handleConfirmOtp}
                  >
                    {isConfirming
                      ? t("common.processing") || "Đang xử lý..."
                      : t("handover.btnConfirmOtp") || "Ký Duyệt & Chuyển Dữ Liệu Ngay"}
                  </Button>
                </div>
              </Card>
            )}

            {/* ──────── STEP 4: HOÀN TẤT & ĐĂNG XUẤT (COMPLETED) ──────── */}
            {senderStatus === "COMPLETED" && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div className="flex flex-col items-center justify-center text-center gap-2 py-2">
                  <div className="w-14 h-14 rounded-full bg-clay-income/20 text-clay-income flex items-center justify-center shadow-clay-raised">
                    <CheckIcon size={28} />
                  </div>
                  <h3 className="font-baloo font-bold text-base text-clay-income">
                    {t("handover.completedTitle") || "Chuyển Giao Thành Công!"}
                  </h3>
                  <p className="clay-caption text-xs max-w-xs">
                    {t("handover.completedSubtitle") ||
                      "Toàn bộ dữ liệu của bạn đã được chuyển giao an toàn sang tài khoản mới. Phiên đăng nhập này đã được khóa."}
                  </p>
                </div>

                {/* Transferred Records Summary Grid */}
                {senderCompletedRecords && (
                  <div className="p-3.5 rounded-clay bg-clay-bg shadow-clay-pressed flex flex-col gap-2 text-xs">
                    <span className="font-bold text-clay-text block border-b border-clay-text/10 pb-1">
                      {t("handover.transferredSummaryTitle") || "Dữ liệu đã chuyển giao thành công"}
                    </span>
                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[11px] pt-1">
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <WalletIcon size={14} className="text-clay-info" />{" "}
                          {t("handover.records.wallets") || "Ví tiền:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {senderCompletedRecords.wallets}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <TransactionIcon size={14} className="text-clay-primary" />{" "}
                          {t("handover.records.transactions") || "Giao dịch:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {senderCompletedRecords.transactions}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <TransferIcon size={14} className="text-clay-warning" />{" "}
                          {t("handover.records.transfers") || "Chuyển tiền:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {senderCompletedRecords.transfers}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <BudgetIcon size={14} className="text-clay-expense" />{" "}
                          {t("handover.records.budgets") || "Ngân sách:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {senderCompletedRecords.budgets}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => navigate("/auth/login")}
                  className="mt-2"
                >
                  {t("handover.backToLogin") || "Đã Hiểu & Về Màn Hình Đăng Nhập"}
                </Button>
              </Card>
            )}

            {/* ──────── STEP 1B: HẾT HẠN (EXPIRED) ──────── */}
            {senderStatus === "EXPIRED" && (
              <Card className="p-5 flex flex-col items-center text-center gap-3 bg-clay-surface shadow-clay-raised">
                <div className="w-14 h-14 rounded-full bg-clay-expense/15 text-clay-expense flex items-center justify-center shadow-clay-raised">
                  <AlertTriangleIcon size={28} />
                </div>
                <h3 className="clay-title-h3 text-clay-text">
                  {t("handover.expiredTitle") || "Mã Chuyển Giao Đã Hết Hạn"}
                </h3>
                <p className="clay-caption text-xs max-w-xs">
                  {t("handover.expiredSubtitle") ||
                    "Thời gian hiệu lực 15 phút đã kết thúc. Vui lòng tạo mã mới để tiếp tục."}
                </p>
                <Button variant="primary" fullWidth onClick={handleInitiateHandover} className="mt-2">
                  {t("handover.btnReInitiate") || "Tạo Mã Mới"}
                </Button>
              </Card>
            )}
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: RECEIVER (BÊN NHẬN - ZALO MỚI)                             */}
        {/* ═════════════════════════════════════════════════════════════════ */}
        {activeTab === "receive" && (
          <div className="flex flex-col gap-4">
            {/* Step Indicator Card */}
            <Card className="p-3 bg-clay-surface shadow-clay-raised">
              <div className="grid grid-cols-3 gap-1 text-center">
                {[
                  { step: 1, label: t("handover.steps.receive1") || "Kết nối" },
                  { step: 2, label: t("handover.steps.receive2") || "Chờ duyệt OTP" },
                  { step: 3, label: t("handover.steps.receive3") || "Tiếp nhận" },
                ].map(({ step, label }) => {
                  const isActive = receiverCurrentStep === step;
                  const isPassed = receiverCurrentStep > step;
                  return (
                    <div
                      key={step}
                      className={`flex flex-col items-center gap-1 transition-all ${
                        isActive
                          ? "text-clay-primary font-bold"
                          : isPassed
                          ? "text-clay-income font-medium"
                          : "text-clay-text-muted"
                      }`}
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
                      <span className="text-[10px] sm:text-xs truncate w-full">{label}</span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* ──────── STEP 1: CHỌN PHƯƠNG THỨC KẾT NỐI (IDLE) ──────── */}
            {receiverStatus === "IDLE" && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div>
                  <h2 className="clay-title-h2 text-clay-primary text-lg">
                    {t("handover.receiverStep1Title") || "Tiếp Nhận Dữ Liệu"}
                  </h2>
                  <p className="clay-caption text-xs mt-1">
                    {t("handover.receiverStep1Subtitle") ||
                      "Chọn phương thức kết nối với tài khoản cũ của bạn"}
                  </p>
                </div>

                {/* Option 1: Camera QR Scan */}
                <div className="p-4 rounded-clay-sm bg-clay-bg/70 border border-clay-text/10 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-clay-sm bg-clay-primary/15 text-clay-primary shadow-clay-raised shrink-0">
                      <CameraIcon size={22} />
                    </div>
                    <div>
                      <h4 className="font-baloo font-bold text-sm text-clay-text">
                        {t("handover.scanQrOption") || "Quét mã QR từ máy cũ"}
                      </h4>
                      <p className="text-xs text-clay-text-muted">
                        {t("handover.scanQrDesc") ||
                          "Mở camera Zalo quét trực tiếp mã QR trên màn hình máy A"}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="primary"
                    fullWidth
                    onClick={handleScanQRCode}
                    disabled={isClaiming}
                    className="text-xs sm:text-sm"
                  >
                    {t("handover.btnScanQr") || "Quét QR"}
                  </Button>
                </div>

                {/* Visual Divider */}
                <div className="flex items-center gap-3 my-0.5">
                  <div className="flex-1 h-[1px] bg-clay-text/10" />
                  <span className="text-[11px] text-clay-text-muted font-bold uppercase tracking-wider">
                    {t("common.or") || "Hoặc"}
                  </span>
                  <div className="flex-1 h-[1px] bg-clay-text/10" />
                </div>

                {/* Option 2: Enter 6-digit PIN manually */}
                <div className="p-4 rounded-clay-sm bg-clay-bg/70 border border-clay-text/10 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-clay-sm bg-clay-warning/15 text-clay-warning shadow-clay-raised shrink-0">
                      <LockIcon size={22} />
                    </div>
                    <div>
                      <h4 className="font-baloo font-bold text-sm text-clay-text">
                        {t("handover.enterPinOption") || "Nhập mã PIN 6 số thủ công"}
                      </h4>
                      <p className="text-xs text-clay-text-muted">
                        {t("handover.enterPinDesc") ||
                          "Nhập chuỗi 6 số hiển thị trên màn hình máy cũ"}
                      </p>
                    </div>
                  </div>

                  <Input
                    placeholder="123456"
                    maxLength={6}
                    value={receiverPinInput}
                    onChange={(e) => setReceiverPinInput(e.target.value.replace(/\D/g, ""))}
                    className="font-baloo text-center tracking-widest text-lg font-bold"
                  />

                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={handleClaimByPin}
                    disabled={isClaiming || receiverPinInput.trim().length !== 6}
                    className="text-xs sm:text-sm font-bold"
                  >
                    {isClaiming
                      ? t("common.processing") || "Đang kết nối..."
                      : t("handover.btnConnectPin") || "Kết Nối Với Tài Khoản Cũ"}
                  </Button>
                </div>
              </Card>
            )}

            {/* ──────── STEP 2: ĐÃ KẾT NỐI -> CHỜ DUYỆT OTP (CLAIMED) ──────── */}
            {receiverStatus === "CLAIMED" && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div>
                  <h2 className="clay-title-h2 text-clay-primary text-lg">
                    {t("handover.receiverStep2Title") || "Đang Chờ Xác Thực"}
                  </h2>
                  <p className="clay-caption text-xs mt-0.5">
                    {t("handover.receiverStep2Subtitle") ||
                      "Đã kết nối thành công với tài khoản nguồn"}
                  </p>
                </div>

                {/* Waiting Pulsing State */}
                <div className="flex flex-col items-center justify-center text-center gap-3 py-4">
                  <div className="w-14 h-14 rounded-full bg-clay-primary/20 text-clay-primary flex items-center justify-center shadow-clay-raised">
                    <RefreshIcon size={28} className="animate-spin" />
                  </div>
                  <div>
                    <h3 className="font-baloo font-bold text-base text-clay-text">
                      {t("handover.connectedWaitingTitle") || "Đã Kết Nối Thành Công!"}
                    </h3>
                    <p className="text-xs text-clay-text-muted mt-1">
                      {t("handover.connectedWith") || "Đang liên kết với:"}{" "}
                      <span className="font-bold text-clay-text">{connectedSourceName}</span>
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-clay-sm bg-clay-info/10 border border-clay-info/25 flex items-start gap-2.5">
                  <ShieldIcon size={18} className="text-clay-info shrink-0 mt-0.5" />
                  <p className="text-xs text-clay-text leading-relaxed">
                    {t("handover.waitingOtpApproval") ||
                      "Vui lòng chờ người dùng trên tài khoản cũ nhập mã OTP xác thực..."}
                  </p>
                </div>

                <div className="p-3 bg-clay-bg rounded-clay-sm text-[11px] text-clay-text-muted text-center">
                  {t("handover.autoListeningNotice") ||
                    "Hệ thống đang tự động lắng nghe và sẽ cập nhật dữ liệu ngay khi hoàn tất."}
                </div>
              </Card>
            )}

            {/* ──────── STEP 3: TIẾP NHẬN DỮ LIỆU THÀNH CÔNG (COMPLETED) ──────── */}
            {receiverStatus === "COMPLETED" && (
              <Card className="p-5 flex flex-col gap-4 bg-clay-surface shadow-clay-raised">
                <div className="flex flex-col items-center justify-center text-center gap-2 py-2">
                  <div className="w-14 h-14 rounded-full bg-clay-income/20 text-clay-income flex items-center justify-center shadow-clay-raised">
                    <CheckIcon size={28} />
                  </div>
                  <h3 className="font-baloo font-bold text-base text-clay-income">
                    {t("handover.receiverSuccessTitle") || "Đã Tiếp Nhận Dữ Liệu Thành Công!"}
                  </h3>
                  <p className="clay-caption text-xs max-w-xs">
                    {t("handover.receiverSuccessSubtitle") ||
                      "Toàn bộ dữ liệu tài chính từ tài khoản cũ đã được chuyển giao nguyên vẹn vào tài khoản Zalo của bạn."}
                  </p>
                </div>

                {/* Receiver Summary Grid */}
                {receiverSummary && (
                  <div className="p-3.5 rounded-clay bg-clay-bg shadow-clay-pressed flex flex-col gap-2 text-xs">
                    <span className="font-bold text-clay-text block border-b border-clay-text/10 pb-1">
                      {t("handover.receivedSummaryTitle") || "Thống kê dữ liệu đã tiếp nhận"}
                    </span>
                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[11px] pt-1">
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <WalletIcon size={14} className="text-clay-info" />{" "}
                          {t("handover.records.wallets") || "Ví tiền:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {receiverSummary.wallets}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <TransactionIcon size={14} className="text-clay-primary" />{" "}
                          {t("handover.records.categories") || "Danh mục:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {receiverSummary.categories}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <TransactionIcon size={14} className="text-clay-primary" />{" "}
                          {t("handover.records.transactions") || "Giao dịch:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {receiverSummary.transactions}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <TransferIcon size={14} className="text-clay-warning" />{" "}
                          {t("handover.records.transfers") || "Chuyển tiền:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {receiverSummary.transfers}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <BudgetIcon size={14} className="text-clay-expense" />{" "}
                          {t("handover.records.budgets") || "Ngân sách:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {receiverSummary.budgets}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-clay-text-muted flex items-center gap-1.5">
                          <SavingGoalIcon size={14} className="text-clay-income" />{" "}
                          {t("handover.records.savingGoals") || "Mục tiêu:"}
                        </span>
                        <span className="font-bold text-clay-primary font-baloo text-xs">
                          {receiverSummary.savingGoals}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-2.5 mt-2">
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => navigate("/transactions")}
                  >
                    {t("handover.viewTransactions") || "Xem Giao Dịch"}
                  </Button>
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => {
                      queryClient.invalidateQueries();
                      navigate("/");
                    }}
                  >
                    {t("handover.goToDashboard") || "Về Bảng Điều Khiển"}
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </main>
    </Page>
  );
};

export default AccountHandoverPage;
