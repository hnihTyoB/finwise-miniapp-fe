import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { CheckIcon, KeyIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";

interface OneTimeSecretModalProps {
  isOpen: boolean;
  secret: string;
  kind: "apiKey" | "webhook";
  onClose: () => void;
}

export const OneTimeSecretModal: React.FC<OneTimeSecretModalProps> = ({
  isOpen,
  secret,
  kind,
  onClose,
}) => {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  useEffect(() => setCopied(false), [isOpen, secret]);

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t(`integrations.secret.${kind}Title`)}
      footer={(
        <Button onClick={onClose} className="px-5 text-sm">
          {t("integrations.secret.done")}
        </Button>
      )}
    >
      <div className="space-y-4">
        <div className="flex gap-3 rounded-clay bg-clay-warning/15 p-4 text-clay-text shadow-clay-pressed">
          <span className="mt-0.5 shrink-0 text-clay-warning"><KeyIcon size={22} /></span>
          <div>
            <p className="font-baloo font-bold">{t("integrations.secret.onceTitle")}</p>
            <p className="mt-1 text-xs text-clay-text-muted">{t("integrations.secret.onceHint")}</p>
          </div>
        </div>

        <div>
          <label htmlFor="one-time-secret" className="mb-2 block px-1 text-sm font-bold text-clay-text">
            {t(`integrations.secret.${kind}Label`)}
          </label>
          <textarea
            id="one-time-secret"
            readOnly
            rows={3}
            value={secret}
            onFocus={(event) => event.currentTarget.select()}
            className="w-full resize-none rounded-clay-sm border border-clay-highlight/50 bg-clay-bg p-3 font-mono text-sm text-clay-text shadow-clay-pressed focus:outline-none focus:ring-2 focus:ring-clay-primary/35"
          />
        </div>

        <Button type="button" variant="secondary" fullWidth onClick={() => void copySecret()} className="gap-2 text-sm">
          {copied && <CheckIcon />}
          {t(copied ? "integrations.secret.copied" : "integrations.secret.copy")}
        </Button>
      </div>
    </Modal>
  );
};
