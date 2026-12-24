import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "../../cn.ts";
import type { Styled } from "./styled.ts";

const variants = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-hover surface-button",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary-hover",
  outline:
    "border-ui border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
  ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
  brand: "bg-brand text-brand-foreground hover:bg-brand-hover surface-button",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive-hover surface-button",
  link: "h-auto! px-0! text-brand underline-offset-4 hover:underline",
} as const;

const sizes = {
  sm: "h-control-sm gap-1.5 px-3 text-sm",
  md: "h-control-md gap-2 px-4 text-sm",
  lg: "h-control-lg gap-2 px-5 text-base",
  icon: "size-control-md",
  "icon-sm": "size-control-sm",
  "icon-lg": "size-control-lg",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export function buttonClass({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    "interactive focus-ring inline-flex shrink-0 items-center justify-center rounded-lg font-medium whitespace-nowrap select-none",
    variants[variant],
    sizes[size],
    className,
  );
}

export type ButtonProps = Styled<BaseButton.Props> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return (
    <BaseButton
      data-slot="button"
      className={buttonClass({ variant, size, className })}
      {...props}
    />
  );
}
