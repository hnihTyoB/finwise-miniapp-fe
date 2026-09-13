import React, { useEffect } from "react";
import { CloseIcon } from "./icons";
import { Button } from "./Button";
import { useI18n } from "@/i18n";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
}) => {
  const { t } = useI18n();
  // Prevent background scrolling when open and handle Escape key
  useEffect(() => {
    if (!isOpen) {
      document.body.style.overflow = "unset";
      return undefined;
    }

    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-end justify-center p-0 sm:items-center sm:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 animate-modal-backdrop-in bg-clay-overlay/55 backdrop-blur-[6px] motion-reduce:animate-none"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="
          relative w-full max-w-lg bg-clay-surface rounded-t-clay-lg sm:rounded-clay-lg 
          shadow-clay-modal border-t border-x sm:border border-clay-highlight/60 p-6 flex flex-col gap-4
          origin-bottom animate-modal-content-in transform motion-reduce:animate-none sm:origin-center
        "
      >
        {/* Header */}
        <div className="flex justify-between items-center pb-2 border-b border-clay-text-muted/10">
          <h3 id="modal-title" className="clay-title-h3">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("accessibility.closeModal")}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-clay-bg text-clay-text-muted hover:text-clay-text shadow-clay-pressed active:translate-y-[1px]"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[60vh] py-2 font-nunito text-clay-text">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="flex justify-end gap-3 pt-3 border-t border-clay-text-muted/10">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
