import type { ComponentProps } from "preact/compat";
import { cn } from "../../cn.ts";

// Soft tones: tinted fill, text pulled toward the foreground so it stays legible in light and dark.
const variants = {
  default: "bg-brand text-brand-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  outline: "border-ui border-border text-foreground",
  success:
    "bg-success/12 text-[color-mix(in_oklch,var(--success),var(--foreground)_25%)]",
  warning:
    "bg-warning/12 text-[color-mix(in_oklch,var(--warning),var(--foreground)_55%)]",
  destructive:
    "bg-destructive/12 text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]",
  info: "bg-info/12 text-[color-mix(in_oklch,var(--info),var(--foreground)_25%)]",
} as const;

export type BadgeVariant = keyof typeof variants;

export function Badge({
  variant = "default",
  className,
  ...props
}: ComponentProps<"span"> & { variant?: BadgeVariant }) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
