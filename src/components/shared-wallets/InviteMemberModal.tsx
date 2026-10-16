import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CopyIcon, CheckIcon, QrCodeIcon, UsersIcon } from "@/components/ui/icons";
import { WalletMemberRole, WalletInvitation } from "@/types/shared-wallet";
import { useCreateInvitation } from "@/hooks/use-shared-wallets";
import { useI18n } from "@/i18n";

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;
  walletName: string;
}

export const InviteMemberModal: React.FC<InviteMemberModalProps> = ({
  isOpen,
  onClose,
  walletId,
  walletName,
}) => {
  const { t } = useI18n();
  const [role, setRole] = useState<WalletMemberRole>("MEMBER");
  const [expiresInDays, setExpiresInDays] = useState<number>(7);
  const [invitation, setInvitation] = useState<WalletInvitation | null>(null);
  const [copied, setCopied] = useState(false);

  const createMutation = useCreateInvitation(walletId);

  const handleGenerate = async () => {
    try {
      const res = await createMutation.mutateAsync({
        role,
        expiresInDays,
      });
      if (res.data) {
        setInvitation(res.data);
      }
    } catch (err) {
      console.error("Failed to create invitation:", err);
    }
  };

  const handleCopy = () => {
    if (!invitation?.inviteCode) return;
    navigator.clipboard.writeText(invitation.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setInvitation(null);
    setCopied(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t("sharedWallet.inviteModal.title", { name: walletName })}
    >
      <div className="flex flex-col gap-4">
        {!invitation ? (
          <>
            <p className="text-sm text-clay-text-muted">
              {t("sharedWallet.inviteModal.description")}
            </p>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-clay-text uppercase tracking-wider">
                {t("sharedWallet.inviteModal.roleLabel")}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("MEMBER")}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-clay-sm border text-left transition-all ${
                    role === "MEMBER"
                      ? "bg-clay-primary/10 border-clay-primary text-clay-primary shadow-clay-pressed font-bold"
                      : "bg-clay-surface border-clay-border text-clay-text hover:bg-clay-bg"
                  }`}
                >
                  <UsersIcon size={20} className={role === "MEMBER" ? "text-clay-primary" : "text-clay-text-muted"} />
                  <span className="text-sm">{t("sharedWallet.inviteModal.roleMember")}</span>
                  <span className="text-[11px] text-clay-text-muted text-center font-normal">
                    {t("sharedWallet.inviteModal.roleMemberDesc")}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("VIEWER")}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-clay-sm border text-left transition-all ${
                    role === "VIEWER"
                      ? "bg-clay-warning/10 border-clay-warning text-clay-warning shadow-clay-pressed font-bold"
                      : "bg-clay-surface border-clay-border text-clay-text hover:bg-clay-bg"
                  }`}
                >
                  <QrCodeIcon size={20} className={role === "VIEWER" ? "text-clay-warning" : "text-clay-text-muted"} />
                  <span className="text-sm">{t("sharedWallet.inviteModal.roleViewer")}</span>
                  <span className="text-[11px] text-clay-text-muted text-center font-normal">
                    {t("sharedWallet.inviteModal.roleViewerDesc")}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-clay-text uppercase tracking-wider">
                {t("sharedWallet.inviteModal.expiryLabel")}
              </label>
              <div className="flex gap-2">
                {[
                  { days: 1, label: t("sharedWallet.inviteModal.expiry1Day") },
                  { days: 7, label: t("sharedWallet.inviteModal.expiry7Days") },
                  { days: 30, label: t("sharedWallet.inviteModal.expiry30Days") },
                ].map((item) => (
                  <button
                    key={item.days}
                    type="button"
                    onClick={() => setExpiresInDays(item.days)}
                    className={`flex-1 py-2 text-xs font-bold rounded-clay-sm border transition-all ${
                      expiresInDays === item.days
                        ? "bg-clay-surface border-clay-primary text-clay-primary shadow-clay-pressed"
                        : "bg-clay-surface border-clay-border text-clay-text-muted hover:text-clay-text"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <Button
              variant="primary"
              onClick={handleGenerate}
              disabled={createMutation.isPending}
              className="w-full mt-2"
            >
              {createMutation.isPending
                ? t("sharedWallet.inviteModal.creating")
                : t("sharedWallet.inviteModal.createBtn")}
            </Button>
          </>
        ) : (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="p-3 bg-white rounded-clay border border-clay-border shadow-clay-raised">
              <img
                src={invitation.qrCodeDataUrl}
                alt={t("sharedWallet.inviteModal.qrAlt")}
                className="w-48 h-48 object-contain rounded-lg"
              />
            </div>

            <div className="w-full">
              <span className="text-xs text-clay-text-muted uppercase tracking-wider font-bold">
                {t("sharedWallet.inviteModal.inviteCodeLabel")}
              </span>
              <div className="flex items-center justify-between gap-2 mt-1.5 p-3 rounded-clay-sm bg-clay-bg border border-clay-highlight shadow-clay-pressed">
                <span className="font-mono text-xl font-bold tracking-widest text-clay-primary select-all">
                  {invitation.inviteCode}
                </span>
                <Button
                  variant={copied ? "primary" : "secondary"}
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 !py-1.5 !px-3"
                >
                  {copied ? (
                    <>
                      <CheckIcon size={16} />
                      <span>{t("sharedWallet.inviteModal.copied")}</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon size={16} />
                      <span>{t("sharedWallet.inviteModal.copy")}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            <Card className="w-full text-left bg-clay-bg/60 border border-clay-border/60 !p-3">
              <p className="text-xs text-clay-text-muted leading-relaxed">
                💡 <span className="font-bold text-clay-text">{t("sharedWallet.inviteModal.guideTitle")}</span> {t("sharedWallet.inviteModal.guideDesc")}
              </p>
            </Card>

            <Button
              variant="secondary"
              onClick={handleClose}
              className="w-full"
            >
              {t("sharedWallet.inviteModal.done")}
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
};
