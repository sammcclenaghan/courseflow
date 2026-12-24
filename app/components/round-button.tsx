import { cn } from "../cn.ts";
import { Button, type ButtonProps } from "./ui/button.tsx";
import { Icon } from "./ui/icon.tsx";

/** The round grey button in a tray's corner: back, or close. */
export function RoundButton({
  icon,
  label,
  className,
  ...props
}: { icon: "chevron-left" | "x"; label: string } & ButtonProps) {
  return (
    <Button
      variant="secondary"
      size="icon"
      aria-label={label}
      {...props}
      className={cn("rounded-pill text-muted-foreground", className)}
    >
      <Icon name={icon} />
    </Button>
  );
}
