import React from "react";

interface CategoryArtworkProps {
  icon?: string | null;
  color?: string | null;
  size?: "sm" | "md" | "lg";
  archived?: boolean;
  className?: string;
}

const dimensions = {
  sm: "h-10 w-10 rounded-clay-sm",
  md: "h-12 w-12 rounded-clay",
  lg: "h-16 w-16 rounded-clay-lg",
};

function CategoryGlyph({ icon }: { icon: string }) {
  if (["laptop", "computer"].includes(icon)) {
    return <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M2 20h20M9 17v3m6-3v3" /></>;
  }
  if (["plane", "travel"].includes(icon)) {
    return <><path d="M22 2 9 15M22 2l-7 20-4-9-9-4 20-7Z" /></>;
  }
  if (["briefcase", "work"].includes(icon)) {
    return <><rect x="3" y="7" width="18" height="13" rx="3" /><path d="M9 7V5h6v2M3 12h18M10 12v2h4v-2" /></>;
  }
  if (["trending-up", "investment"].includes(icon)) {
    return <><path d="m4 17 6-6 4 4 6-8" /><path d="M15 7h5v5" /></>;
  }
  if (["utensils", "food"].includes(icon)) {
    return <><path d="M7 3v8m-3-8v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 5-3 8h6c0-3-1-6-3-8Zm0 8v10" /></>;
  }
  if (["shopping-basket", "groceries"].includes(icon)) {
    return <><path d="m5 10 3-6m11 6-3-6M3 10h18l-2 10H5L3 10Z" /><path d="M9 14v3m6-3v3" /></>;
  }
  if (["chef-hat", "restaurant"].includes(icon)) {
    return <><path d="M6 13a4 4 0 0 1 1-8 5 5 0 0 1 10 0 4 4 0 0 1 1 8v7H6v-7Z" /><path d="M6 16h12" /></>;
  }
  if (["car", "transport"].includes(icon)) {
    return <><path d="m5 16-1-3 2-6h12l2 6-1 3H5Z" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /><path d="M6 12h12" /></>;
  }
  if (["shopping-bag", "shopping"].includes(icon)) {
    return <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>;
  }
  if (["receipt", "bills"].includes(icon)) {
    return <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6m-6 4h6m-6 4h4" /></>;
  }
  if (["heart-pulse", "health"].includes(icon)) {
    return <><path d="M20 5c-2-2-6-2-8 1-2-3-6-3-8-1-3 3-1 8 8 15 9-7 11-12 8-15Z" /><path d="M6 12h3l1-3 3 6 1-3h4" /></>;
  }
  if (["gamepad-2", "entertainment"].includes(icon)) {
    return <><path d="M7 8h10c3 0 5 3 4 7l-1 4c-1 2-3 2-4 0l-1-2H9l-1 2c-1 2-3 2-4 0l-1-4c-1-4 1-7 4-7Z" /><path d="M7 11v4m-2-2h4m7-1h.01m2 2h.01" /></>;
  }
  if (["graduation-cap", "education"].includes(icon)) {
    return <><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11v5c3 3 9 3 12 0v-5m4-2v7" /></>;
  }
  if (["home", "housing"].includes(icon)) {
    return <><path d="m3 11 9-8 9 8v10H3V11Z" /><path d="M9 21v-6h6v6" /></>;
  }
  if (["gift", "bonus"].includes(icon)) {
    return <><rect x="3" y="9" width="18" height="12" rx="2" /><path d="M12 9v12M3 13h18M7 9c-3 0-3-5 0-5 2 0 5 5 5 5m5 0c3 0 3-5 0-5-2 0-5 5-5 5" /></>;
  }
  return <><circle cx="12" cy="12" r="9" /><path d="M12 8v8m-4-4h8" /></>;
}

export const CategoryArtwork: React.FC<CategoryArtworkProps> = ({
  icon = "circle-plus",
  color = "#8B7CF6",
  size = "md",
  archived = false,
  className = "",
}) => (
  <div
    aria-hidden="true"
    className={`${dimensions[size]} flex shrink-0 items-center justify-center border-2 border-clay-highlight/50 text-white shadow-clay-raised transition-all duration-200 ease-in-out ${archived ? "grayscale opacity-55" : ""} ${className}`}
    style={{ backgroundColor: color || "#8B7CF6" }}
  >
    <svg
      width={size === "lg" ? 34 : size === "sm" ? 22 : 26}
      height={size === "lg" ? 34 : size === "sm" ? 22 : 26}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <CategoryGlyph icon={icon || "circle-plus"} />
    </svg>
  </div>
);
