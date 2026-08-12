import React from "react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useThemeStore } from "@/stores/theme-store";

export const ThemeControl: React.FC = () => {
  const { theme, setTheme } = useThemeStore();

  return (
    <div
      className="fixed z-[1001] flex items-center"
      style={{
        top: "calc(var(--zaui-safe-area-inset-top, env(safe-area-inset-top, 0px)) + 8px)",
        right: "calc(env(safe-area-inset-right, 0px) + 96px)",
      }}
    >
      <ThemeToggle theme={theme} onChange={setTheme} variant="compact" />
    </div>
  );
};
