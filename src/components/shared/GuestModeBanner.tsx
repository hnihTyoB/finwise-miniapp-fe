import React from "react";
import { useNavigate } from "zmp-ui";
import { useAuthStore } from "@/stores/auth-store";
import { useI18n } from "@/i18n";
import { SparklesIcon } from "@/components/ui/icons";

export const GuestModeBanner: React.FC<{ className?: string }> = ({ className = "" }) => {
  const { isGuest } = useAuthStore();
  const navigate = useNavigate();
  const { t, locale } = useI18n();

  if (!isGuest) return null;

  const isEn = locale === "en";
  const badgeText =
    t("guest.badge") !== "guest.badge"
      ? t("guest.badge")
      : t("auth.guest.badge") !== "auth.guest.badge"
      ? t("auth.guest.badge")
      : isEn
      ? "Demo Mode"
      : "Chế độ Dùng thử";

  const bannerText =
    t("guest.bannerMessage") !== "guest.bannerMessage"
      ? t("guest.bannerMessage")
      : t("auth.guest.bannerMessage") !== "auth.guest.bannerMessage"
      ? t("auth.guest.bannerMessage")
      : isEn
      ? "You are exploring FinWise with sample data. Data is not synced to the cloud."
      : "Bạn đang trải nghiệm FinWise với dữ liệu mẫu. Dữ liệu chưa được đồng bộ đám mây.";

  const loginText =
    t("guest.loginNow") !== "guest.loginNow"
      ? t("guest.loginNow")
      : t("auth.guest.loginNow") !== "auth.guest.loginNow"
      ? t("auth.guest.loginNow")
      : isEn
      ? "Sign in now"
      : "Đăng nhập ngay";

  return (
    <div className={`w-full max-w-sm mx-auto my-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 shadow-clay-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in ${className}`}>
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
          <SparklesIcon size={16} aria-hidden="true" />
        </div>
        <div className="space-y-1 text-left">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-md bg-amber-500/20 border border-amber-500/30 px-2 pt-0.5 font-nunito text-[11px] font-bold text-amber-700 dark:text-amber-300 leading-normal">
              {badgeText}
            </span>
          </div>
          <p className="font-nunito text-xs text-clay-text-muted leading-relaxed">
            {bannerText}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate("/login")}
        className="shrink-0 self-end sm:self-center px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-nunito text-xs font-bold shadow-sm transition-[background-color,transform] duration-150 focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 focus-visible:ring-offset-1 touch-manipulation"
      >
        {loginText}
      </button>
    </div>
  );
};
