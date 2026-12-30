import React from "react";
import { useAccountStore } from "@/stores/account-store";
import { Avatar } from "@/components/ui/Avatar";
import { useI18n } from "@/i18n";

export const AccountTransitionOverlay: React.FC = () => {
  const isSwitching = useAccountStore((state) => state.isSwitching);
  const targetUser = useAccountStore((state) => state.targetSwitchUser);
  const { t } = useI18n();

  if (!isSwitching) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-clay-bg/85 backdrop-blur-md transition-all duration-300 pointer-events-auto"
    >
      <div className="flex flex-col items-center gap-4 p-6 rounded-clay-2xl bg-clay-surface/90 border border-clay-highlight shadow-clay-card max-w-xs text-center animate-pulse">
        <div className="relative">
          <Avatar
            size="lg"
            src={targetUser?.avatarUrl || undefined}
            alt={targetUser?.fullName || t("common.user")}
            positionX={targetUser?.avatarPositionX}
            positionY={targetUser?.avatarPositionY}
            className="border-clay-primary shadow-clay-hover !w-20 !h-20"
          />
          <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-clay-primary text-clay-on-primary shadow-clay-raised border border-clay-highlight">
            <svg
              className="animate-spin h-4 w-4 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
          </div>
        </div>

        <div className="space-y-1">
          <p className="font-baloo font-bold text-clay-text text-base">
            {targetUser?.fullName || targetUser?.email || t("common.user")}
          </p>
          <p className="font-nunito text-xs text-clay-primary font-semibold">
            {t("auth.switcher.switchingMessage") !== "auth.switcher.switchingMessage"
              ? t("auth.switcher.switchingMessage")
              : "Đang chuyển đổi tài khoản..."}
          </p>
        </div>
      </div>
    </div>
  );
};
