import React from "react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useThemeStore } from "@/stores/theme-store";

export const ThemeControl: React.FC = () => {
  const { theme, setTheme } = useThemeStore();

  return <ThemeToggle theme={theme} onChange={setTheme} variant="compact" />;
};
