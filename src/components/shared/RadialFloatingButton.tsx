import React, { useEffect, useState } from "react";
import { useNavigate } from "zmp-ui";
import {
  CameraIcon,
  PlusIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { usePermission } from "@/hooks/use-permission";
import { PERMISSIONS } from "@/common/constants";
import { analytics } from "@/lib/analytics";

export interface RadialFloatingButtonProps {
  className?: string;
}

export const RadialFloatingButton: React.FC<RadialFloatingButtonProps> = ({
  className = "",
}) => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { hasPermission } = usePermission();
  const canCreateTx = hasPermission(PERMISSIONS.TRANSACTION_CREATE);

  const [isOpen, setIsOpen] = useState(false);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!canCreateTx) {
    return null;
  }

  const handleAction = (action: "create" | "scan", type?: "EXPENSE" | "INCOME") => {
    setIsOpen(false);
    if (action === "scan") {
      analytics.track("receipt_scan_started", { source: "radial_floating_button" });
    }
    navigate("/transactions", {
      state: {
        action,
        ...(type ? { type } : {}),
      },
    });
  };

  const actionItems = [
    {
      id: "income",
      title: t("home.quickIncome") || "Thu nhập",
      icon: TrendingUpIcon,
      iconColor: "text-clay-on-status",
      iconBg: "bg-clay-income text-clay-on-status",
      onClick: () => handleAction("create", "INCOME"),
      delayClass: "delay-[80ms]",
    },
    {
      id: "scan",
      title: t("home.quickScan") || "Quét bill",
      icon: CameraIcon,
      iconColor: "text-white",
      iconBg: "bg-clay-info text-white",
      onClick: () => handleAction("scan"),
      delayClass: "delay-[40ms]",
    },
    {
      id: "expense",
      title: t("home.quickExpense") || "Chi tiêu",
      icon: TrendingDownIcon,
      iconColor: "text-clay-on-status",
      iconBg: "bg-clay-expense text-clay-on-status",
      onClick: () => handleAction("create", "EXPENSE"),
      delayClass: "delay-[0ms]",
    },
  ];

  return (
    <>
      {/* Backdrop overlay for dismissing */}
      <div
        className={`fixed inset-0 z-30 bg-clay-overlay/25 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />

      {/* Floating Action Container at bottom right */}
      <div
        className={`fixed bottom-[calc(var(--zaui-safe-area-inset-bottom,env(safe-area-inset-bottom,0px))+24px)] right-4 sm:right-6 z-40 flex flex-col items-center ${className}`}
      >
        {/* Child action icons extending vertically upwards */}
        <div
          role="menu"
          aria-label={t("home.quickActions") || "Ghi chép nhanh"}
          className={`flex flex-col items-center gap-3.5 mb-3 transition-[opacity,transform] duration-300 ease-out ${
            isOpen
              ? "opacity-100 translate-y-0 pointer-events-auto"
              : "opacity-0 translate-y-6 pointer-events-none"
          }`}
        >
          {actionItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={item.onClick}
                tabIndex={isOpen ? 0 : -1}
                aria-label={item.title}
                className={`group flex flex-col items-center cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-clay-primary/60 rounded-full transition-transform duration-200 hover:scale-105 active:scale-95 motion-reduce:transition-none ${item.delayClass}`}
              >
                {/* Icon bubble */}
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full border border-clay-highlight/50 shadow-clay-modal group-hover:shadow-clay-hover group-active:shadow-clay-pressed transition-[box-shadow,transform] duration-200 ${item.iconBg}`}
                >
                  <IconComponent
                    size={22}
                    className={`${item.iconColor} transition-transform duration-200 group-hover:scale-110`}
                    aria-hidden="true"
                  />
                </span>

                {/* Title badge beneath the icon */}
                <span className="mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-nunito font-extrabold text-clay-text bg-clay-surface/95 border border-clay-highlight/60 shadow-clay-raised whitespace-nowrap transition-colors group-hover:text-clay-primary">
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Radial Trigger Button */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          aria-label={
            isOpen
              ? t("home.closeFloatingMenu") || "Đóng ghi chép nhanh"
              : t("home.openFloatingMenu") || "Mở ghi chép nhanh"
          }
          className="flex h-14 w-14 items-center justify-center rounded-full bg-clay-primary text-white border-2 border-clay-highlight/60 shadow-clay-modal hover:shadow-clay-hover active:shadow-clay-pressed hover:scale-105 active:scale-95 transition-[transform,box-shadow,background-color] duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-clay-primary/50 cursor-pointer touch-manipulation motion-reduce:transition-none"
        >
          <PlusIcon
            size={26}
            className={`text-white transition-transform duration-300 ease-out ${
              isOpen ? "rotate-45 scale-110" : "rotate-0 scale-100"
            }`}
            aria-hidden="true"
          />
        </button>
      </div>
    </>
  );
};

