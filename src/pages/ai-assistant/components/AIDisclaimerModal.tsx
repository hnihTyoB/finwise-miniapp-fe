import React from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  AlertTriangleIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "@/components/ui/icons";
import { useI18n } from "@/i18n";

export interface AIDisclaimerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AIDisclaimerModal: React.FC<AIDisclaimerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useI18n();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("ai.disclaimer.title")}
      footer={
        <Button
          variant="primary"
          className="w-full py-2.5 text-sm font-bold shadow-clay-button"
          onClick={onClose}
        >
          {t("ai.disclaimer.confirm")}
        </Button>
      }
    >
      <div className="flex flex-col gap-3.5 text-left">
        {/* Warning Badge Header */}
        <div className="flex items-start gap-3 rounded-2xl border border-clay-warning/35 bg-clay-warning/10 p-3 shadow-clay-card">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-clay-warning/20 text-clay-warning">
            <AlertTriangleIcon size={18} />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-baloo text-xs font-bold uppercase tracking-wider text-clay-warning">
              {t("ai.disclaimer.badge")}
            </h4>
            <p className="font-nunito text-xs text-clay-text-muted leading-relaxed">
              {t("ai.disclaimer.lead")}
            </p>
          </div>
        </div>

        {/* 3 Key Warning Points */}
        <div className="space-y-2.5">
          {/* Point 1: Possibility of AI Errors */}
          <div className="flex items-start gap-3 rounded-xl border border-clay-highlight/40 bg-clay-surface p-3 shadow-clay-card">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-clay-expense/15 text-clay-expense">
              <AlertTriangleIcon size={15} />
            </div>
            <div className="space-y-0.5">
              <h5 className="font-baloo text-xs font-bold text-clay-text">
                {t("ai.disclaimer.points.accuracy.title")}
              </h5>
              <p className="font-nunito text-xs text-clay-text-muted leading-relaxed">
                {t("ai.disclaimer.points.accuracy.desc")}
              </p>
            </div>
          </div>

          {/* Point 2: Informational Purpose Only */}
          <div className="flex items-start gap-3 rounded-xl border border-clay-highlight/40 bg-clay-surface p-3 shadow-clay-card">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-clay-primary/15 text-clay-primary">
              <SparklesIcon size={15} />
            </div>
            <div className="space-y-0.5">
              <h5 className="font-baloo text-xs font-bold text-clay-text">
                {t("ai.disclaimer.points.advisory.title")}
              </h5>
              <p className="font-nunito text-xs text-clay-text-muted leading-relaxed">
                {t("ai.disclaimer.points.advisory.desc")}
              </p>
            </div>
          </div>

          {/* Point 3: User Verification Responsibility */}
          <div className="flex items-start gap-3 rounded-xl border border-clay-highlight/40 bg-clay-surface p-3 shadow-clay-card">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-clay-income/15 text-clay-income">
              <ShieldCheckIcon size={15} />
            </div>
            <div className="space-y-0.5">
              <h5 className="font-baloo text-xs font-bold text-clay-text">
                {t("ai.disclaimer.points.responsibility.title")}
              </h5>
              <p className="font-nunito text-xs text-clay-text-muted leading-relaxed">
                {t("ai.disclaimer.points.responsibility.desc")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
