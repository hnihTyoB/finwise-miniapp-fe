import React, { useEffect } from "react";
import { CloseIcon } from "./icons";
import { Button } from "./Button";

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
  // Prevent background scrolling when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#2D2A45]/45 backdrop-blur-[6px] transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div
        className="
          relative w-full max-w-lg bg-clay-surface rounded-t-clay-lg sm:rounded-clay-lg 
          shadow-[15px_15px_30px_rgba(163,150,208,0.55),-10px_-10px_20px_rgba(255,255,255,0.9)] 
          border-t border-x sm:border border-white/60 p-6 flex flex-col gap-4
          transform transition-all duration-300 ease-out translate-y-0 sm:scale-100
          animate-slide-up
        "
      >
        {/* Header */}
        <div className="flex justify-between items-center pb-2 border-b border-clay-text-muted/10">
          <h3 className="clay-title-h3">{title}</h3>
          <button
            onClick={onClose}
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
