import type { ReactNode } from "react";

type BadgeVariant = "forest" | "accent" | "beige" | "brown";

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  forest: "bg-forest text-white",
  accent: "bg-accent text-ink",
  beige: "bg-beige text-ink border border-brown/20",
  brown: "bg-brown text-white",
};

export function Badge({
  variant = "beige",
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
