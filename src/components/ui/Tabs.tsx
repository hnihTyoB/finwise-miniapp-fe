import React from "react";

export interface TabItem {
  key: string;
  label: string;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (key: string) => void;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  className = "",
}) => {
  return (
    <div
      role="tablist"
      className={`
        bg-clay-surface p-1.5 rounded-full shadow-clay-pressed flex w-full relative select-none
        ${className}
      `}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={`
              flex-1 text-center py-2 px-2 sm:px-4 text-xs sm:text-sm leading-tight font-baloo font-semibold rounded-full
              transition-all duration-200 ease-in-out focus:outline-none z-10
              ${
                isActive
                  ? "bg-clay-primary text-clay-on-primary shadow-clay-raised transform translate-y-0 border border-clay-primary-dark/20"
                  : "text-clay-text-muted hover:text-clay-text bg-transparent"
              }
            `}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};
