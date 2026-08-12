import React from "react";

interface WalletArtworkProps {
  icon?: string | null;
  color?: string | null;
  size?: "sm" | "md" | "lg";
  archived?: boolean;
}

const dimensions = {
  sm: "w-11 h-11 rounded-clay-sm",
  md: "w-14 h-14 rounded-clay",
  lg: "w-20 h-20 rounded-clay-lg",
};

function ArtworkIcon({ icon }: { icon: string }) {
  if (icon === "bank") {
    return <path d="M4 9 12 4l8 5M6 10v7m4-7v7m4-7v7m4-7v7M4 20h16" />;
  }
  if (icon === "card") {
    return <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h4" /></>;
  }
  if (icon === "cash") {
    return <><rect x="3" y="6" width="18" height="12" rx="3" /><circle cx="12" cy="12" r="3" /><path d="M7 9H6v1m11-1h1v1M7 15H6v-1m11 1h1v-1" /></>;
  }
  if (icon === "savings") {
    return <><path d="M5 11c0-4 3-7 8-7 4 0 7 2 7 6 0 2-1 4-3 5v3h-3v-2H9v2H6v-3c-1-1-2-2-2-4H2" /><circle cx="15.5" cy="8.5" r=".5" fill="currentColor" /></>;
  }
  return <><path d="M4 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h13" /><path d="M16 12h5v4h-5a2 2 0 0 1 0-4Z" /></>;
}

export const WalletArtwork: React.FC<WalletArtworkProps> = ({
  icon = "wallet",
  color = "#8B7CF6",
  size = "md",
  archived = false,
}) => (
  <div
    className={`${dimensions[size]} shrink-0 flex items-center justify-center text-clay-on-primary shadow-clay-raised border-2 border-clay-highlight/50 transition-all duration-200 ease-in-out ${archived ? "grayscale opacity-60" : ""}`}
    style={{ backgroundColor: color || "#8B7CF6" }}
    aria-hidden="true"
  >
    <svg width={size === "lg" ? 40 : 28} height={size === "lg" ? 40 : 28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ArtworkIcon icon={icon || "wallet"} />
    </svg>
  </div>
);
