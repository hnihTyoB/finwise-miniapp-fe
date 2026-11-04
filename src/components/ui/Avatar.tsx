import React from "react";
import { useI18n } from "@/i18n";

export interface AvatarProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  size?: "sm" | "md" | "lg";
  positionX?: number;
  positionY?: number;
}

export const Avatar: React.FC<AvatarProps> = ({
  size = "md",
  className = "",
  src,
  alt,
  positionX = 50,
  positionY = 50,
  style,
  ...props
}) => {
  const { t } = useI18n();
  const sizeStyles = {
    sm: "w-10 h-10 border-2",
    md: "w-14 h-14 border-[3px]",
    lg: "w-20 h-20 border-4",
  };

  const sizeDimensions = {
    sm: 40,
    md: 56,
    lg: 80,
  };

  const defaultAvatar = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%238B7CF6'><circle cx='12' cy='8' r='4'/><path d='M12 14c-6.1 0-8 4-8 4v2h16v-2s-1.9-4-8-4z'/></svg>";

  return (
    <div
      className={`
        rounded-full bg-clay-surface border-clay-highlight shadow-clay-raised overflow-hidden inline-block flex-shrink-0
        ${sizeStyles[size]}
        ${className}
      `}
    >
      <img
        src={src || defaultAvatar}
        alt={alt || t("accessibility.userAvatar")}
        width={props.width ?? sizeDimensions[size]}
        height={props.height ?? sizeDimensions[size]}
        className="w-full h-full object-cover rounded-full"
        style={{
          ...style,
          objectPosition: `${positionX}% ${positionY}%`,
        }}
        {...props}
      />
    </div>
  );
};
