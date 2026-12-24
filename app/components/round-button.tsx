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
      className={cn(
        // A finger gets 44px of it.
        "relative rounded-pill text-muted-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-[5px]",
        className,
      )}
    >
      <Icon name={icon} />
    </Button>
  );
}
