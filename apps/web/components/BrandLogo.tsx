interface BrandLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  xs: "w-6 h-6",
  sm: "w-8 h-8 sm:w-9 sm:h-9",
  md: "w-10 h-10",
  lg: "w-14 h-14",
  xl: "w-16 h-16 sm:w-20 sm:h-20",
};

export default function BrandLogo({ size = "sm", className = "" }: BrandLogoProps) {
  return (
    <img
      src="/logo.png"
      alt="DrowsiGuard Official Logo"
      className={`${SIZE_MAP[size]} rounded-full object-contain shrink-0 select-none drop-shadow-[0_2px_10px_rgba(76,215,246,0.28)] ${className}`}
    />
  );
}
