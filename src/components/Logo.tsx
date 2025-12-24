import { Zap } from "lucide-react";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "default" | "light" | "dark";
}

export const Logo = ({ size = "md", variant = "default" }: LogoProps) => {
  const sizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-4xl",
  };

  const iconSizes = {
    sm: "h-5 w-5",
    md: "h-7 w-7",
    lg: "h-10 w-10",
  };

  const variants = {
    default: "text-foreground",
    light: "text-primary-foreground",
    dark: "text-foreground",
  };

  return (
    <div className={`flex items-center gap-2 ${variants[variant]}`}>
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-accent rounded-lg blur-sm opacity-60" />
        <div className="relative bg-gradient-accent p-1.5 rounded-lg">
          <Zap className={`${iconSizes[size]} text-accent-foreground fill-current`} />
        </div>
      </div>
      <span className={`font-extrabold tracking-tight ${sizes[size]}`}>
        IMPULSO
      </span>
    </div>
  );
};
