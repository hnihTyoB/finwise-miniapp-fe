import React from "react";
import { ThemeMode } from "@/stores/theme-store";
import { useI18n } from "@/i18n";

export interface ThemeToggleProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  theme: ThemeMode;
  onChange: (theme: ThemeMode) => void;
  variant?: "switch" | "compact";
}

const SunIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="3.5" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
  </svg>
);

const MoonIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />
  </svg>
);

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onChange,
  variant = "switch",
  className = "",
  onClick,
  ...props
}) => {
  const { t } = useI18n();
  const isDark = theme === "dark";
  const nextThemeLabel = t(isDark ? "theme.switchToLight" : "theme.switchToDark");
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onChange(isDark ? "light" : "dark");
    onClick?.(event);
  };

  if (variant === "compact") {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={nextThemeLabel}
        title={nextThemeLabel}
        {...props}
        className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-clay-border bg-clay-surface text-clay-primary shadow-clay-raised transition-all duration-200 ease-in-out active:shadow-clay-pressed focus:outline-none focus:ring-2 focus:ring-clay-primary/35 ${className}`}
        onClick={handleClick}
      >
        {isDark ? <MoonIcon /> : <SunIcon />}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={nextThemeLabel}
      title={nextThemeLabel}
      className={`relative inline-flex h-8 w-14 flex-none items-center rounded-full border border-clay-border bg-clay-surface p-1 text-clay-text-muted shadow-clay-pressed transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-clay-primary/35 ${className}`}
      {...props}
      onClick={handleClick}
    >
      <span className="absolute left-1.5 text-clay-warning"><SunIcon /></span>
      <span className="absolute right-1.5 text-clay-info"><MoonIcon /></span>
      <span
        aria-hidden="true"
        className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full bg-clay-primary text-clay-on-primary shadow-clay-raised transition-all duration-200 ease-in-out ${isDark ? "translate-x-6" : "translate-x-0"}`}
      >
        {isDark ? <MoonIcon /> : <SunIcon />}
      </span>
    </button>
  );
};
