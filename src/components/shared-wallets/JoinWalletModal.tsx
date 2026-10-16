import React, { useState, useEffect } from "react";
import { scanQRCode } from "zmp-sdk/apis";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { SharedWalletBadge } from "./SharedWalletBadge";
import { UsersIcon, QrCodeIcon } from "@/components/ui/icons";
import { useAcceptInvitation, useInvitationPreview } from "@/hooks/use-shared-wallets";
import { useI18n } from "@/i18n";

interface JoinWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCode?: string;
  onSuccess?: (walletId: string) => void;
}

export const parseInviteCode = (content: string): string => {
  if (!content) return "";
  const trimmed = content.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object" && parsed.code) {
      return String(parsed.code).trim().toUpperCase();
    }
  } catch {
    // Not JSON
  }
  if (trimmed.includes("code=")) {
    const match = trimmed.match(/code=([A-Za-z0-9-]+)/);
    if (match && match[1]) {
      return match[1].trim().toUpperCase();
    }
  }
  const fwMatch = trimmed.match(/FW-[A-Za-z0-9]{5,10}/i);
  if (fwMatch) {
    return fwMatch[0].toUpperCase();
  }
  return trimmed.toUpperCase();
};

export const JoinWalletModal: React.FC<JoinWalletModalProps> = ({
  isOpen,
  onClose,
  initialCode = "",
  onSuccess,
}) => {
  const { t } = useI18n();
  const [code, setCode] = useState(initialCode);
  const [nickname, setNickname] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
    }
  }, [initialCode]);

  const cleanCode = code.trim().toUpperCase();
  const { data: previewRes, isLoading: isPreviewLoading, error: previewError } =
    useInvitationPreview(cleanCode, cleanCode.length >= 4);

  const acceptMutation = useAcceptInvitation();

  const preview = previewRes?.data;

  const handleScanQR = async () => {
    setErrorMsg(null);
    setIsScanning(true);
    try {
      const res = await scanQRCode({});
      const scanRes = res as unknown as { content?: string; data?: string } | undefined;
      const scannedContent = scanRes?.content || scanRes?.data || "";
      if (!scannedContent) {
        setErrorMsg(t("sharedWallet.joinModal.noQrContent"));
        return;
      }
      const extractedCode = parseInviteCode(scannedContent);
      if (extractedCode) {
        setCode(extractedCode);
      } else {
        setErrorMsg(t("sharedWallet.joinModal.invalidQrFormat"));
      }
    } catch (err) {
      console.warn("Scan QR failed or cancelled:", err);
      setErrorMsg(t("sharedWallet.joinModal.cameraError"));
    } finally {
      setIsScanning(false);
    }
  };

  const handleJoin = async () => {
    if (!cleanCode) return;
    setErrorMsg(null);
    try {
      const res = await acceptMutation.mutateAsync({
        inviteCode: cleanCode,
        nickname: nickname.trim() || undefined,
      });
      if (res.data) {
        onClose();
        setCode("");
        setNickname("");
        if (onSuccess && preview?.walletId) {
          onSuccess(preview.walletId);
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t("sharedWallet.joinModal.joinFailed");
      setErrorMsg(message);
    }
  };

  const handleClose = () => {
    setCode("");
    setNickname("");
    setErrorMsg(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t("sharedWallet.joinModal.title")}
    >
      <div className="flex flex-col gap-4">
        {/* Prominent Scan QR Button */}
        <Button
          type="button"
          variant="secondary"
          onClick={handleScanQR}
          disabled={isScanning}
          className="w-full flex items-center justify-center gap-2.5 !py-3 !bg-clay-primary/10 border-2 border-clay-primary/30 text-clay-primary hover:!bg-clay-primary/20 shadow-clay-raised"
        >
          <QrCodeIcon size={22} className="text-clay-primary" />
          <span className="font-bold text-sm">
            {isScanning
              ? t("sharedWallet.joinModal.openingCamera")
              : t("sharedWallet.joinModal.scanCamera")}
          </span>
        </Button>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-[1px] bg-clay-border/80" />
          <span className="text-[11px] text-clay-text-muted font-bold uppercase tracking-wider">
            {t("sharedWallet.joinModal.orManual")}
          </span>
          <div className="flex-1 h-[1px] bg-clay-border/80" />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-clay-text uppercase tracking-wider">
            {t("sharedWallet.joinModal.codeLabel")}
          </label>
          <Input
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setErrorMsg(null);
            }}
            placeholder={t("sharedWallet.joinModal.codePlaceholder")}
            className="font-mono text-center tracking-widest uppercase font-bold text-lg"
          />
        </div>

        {/* Preview Card */}
        {isPreviewLoading && cleanCode.length >= 4 && (
          <div className="p-4 rounded-clay bg-clay-bg/60 border border-clay-border animate-pulse flex items-center justify-center text-sm text-clay-text-muted">
            {t("sharedWallet.joinModal.checking")}
          </div>
        )}

        {preview && (
          <Card className="flex flex-col gap-3 !p-4 bg-clay-primary/5 border border-clay-primary/20">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs text-clay-text-muted">{t("sharedWallet.joinModal.invitedTo")}</span>
                <h4 className="font-baloo text-lg font-bold text-clay-text">
                  {preview.walletName}
                </h4>
              </div>
              <SharedWalletBadge role={preview.role} />
            </div>

            <div className="flex items-center gap-2.5 pt-2 border-t border-clay-border/40">
              <Avatar
                src={preview.inviterAvatar || undefined}
                alt={preview.inviterName}
                size="sm"
              />
              <div className="flex flex-col">
                <span className="text-xs text-clay-text-muted">{t("sharedWallet.joinModal.inviter")}</span>
                <span className="text-sm font-bold text-clay-text">
                  {preview.inviterName}
                </span>
              </div>
              <div className="ml-auto flex items-center gap-1 text-xs text-clay-text-muted">
                <UsersIcon size={14} />
                <span>{t("sharedWallet.joinModal.memberCount", { count: preview.activeMemberCount })}</span>
              </div>
            </div>
          </Card>
        )}

        {previewError && cleanCode.length >= 4 && (
          <div className="p-3 rounded-clay-sm bg-clay-expense/10 border border-clay-expense/30 text-xs text-clay-expense font-semibold text-center">
            {t("sharedWallet.joinModal.invalidOrExpired")}
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-clay-sm bg-clay-expense/10 border border-clay-expense/30 text-xs text-clay-expense font-semibold text-center">
            {errorMsg}
          </div>
        )}

        {preview && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-clay-text uppercase tracking-wider">
              {t("sharedWallet.joinModal.nicknameLabel")}
            </label>
            <Input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={t("sharedWallet.joinModal.nicknamePlaceholder")}
              maxLength={50}
            />
          </div>
        )}

        <Button
          variant="primary"
          onClick={handleJoin}
          disabled={!preview || acceptMutation.isPending}
          className="w-full mt-2"
        >
          {acceptMutation.isPending
            ? t("sharedWallet.joinModal.joining")
            : t("sharedWallet.joinModal.joinBtn")}
        </Button>
      </div>
    </Modal>
  );
};
