import React from "react";
import { Avatar } from "@/components/ui/Avatar";
import { useI18n } from "@/i18n";

interface MemberAvatarItem {
  id?: string;
  name?: string | null;
  avatarUrl?: string | null;
}

interface MemberAvatarStackProps {
  members: MemberAvatarItem[];
  max?: number;
  size?: "sm" | "md";
  className?: string;
}

export const MemberAvatarStack: React.FC<MemberAvatarStackProps> = ({
  members,
  max = 3,
  size = "sm",
  className = "",
}) => {
  const { t } = useI18n();

  if (!members || members.length === 0) return null;

  const visibleMembers = members.slice(0, max);
  const remainingCount = members.length - max;
  const defaultMember = t("sharedWallet.analytics.defaultMemberName");

  const sizeClasses = {
    sm: "w-7 h-7 -ml-2 text-[10px]",
    md: "w-9 h-9 -ml-3 text-xs",
  };

  return (
    <div className={`flex items-center pl-2 ${className}`}>
      {visibleMembers.map((member, index) => (
        <div
          key={member.id || index}
          className="relative inline-block transition-transform hover:scale-110 hover:z-10"
          title={member.name || defaultMember}
        >
          <Avatar
            src={member.avatarUrl || undefined}
            alt={member.name || defaultMember}
            size="sm"
            className={`${size === "sm" ? "!w-7 !h-7 !border-[1.5px]" : "!w-9 !h-9 !border-2"} !border-clay-surface ring-2 ring-clay-highlight/50 shadow-clay-raised -ml-2 first:ml-0`}
          />
        </div>
      ))}

      {remainingCount > 0 && (
        <div
          className={`flex items-center justify-center font-nunito font-bold rounded-full bg-clay-surface border border-clay-highlight text-clay-text-muted shadow-clay-raised z-0 ${sizeClasses[size]}`}
          title={t("sharedWallet.card.moreMembers", { count: remainingCount })}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
};
