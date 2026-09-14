import React, { ImgHTMLAttributes } from "react";
import finwiseLogo from "@/static/logo.png";

export interface LogoProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  size?: number | string;
  className?: string;
  alt?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 40,
  className = "",
  alt = "FinWise Logo",
  style,
  ...props
}) => {
  const dimensionStyle =
    typeof size === "number"
      ? { width: `${size}px`, height: `${size}px` }
      : { width: size, height: size };

  return (
    <img
      src={finwiseLogo}
      alt={alt}
      className={`object-contain select-none shrink-0 ${className}`}
      style={{ ...dimensionStyle, ...style }}
      draggable={false}
      {...props}
    />
  );
};

export default Logo;
