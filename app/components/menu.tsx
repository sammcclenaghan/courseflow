// One choice from a short list, in a Family-style menu: a roomy white card with a row per choice.
import { cn } from "../cn.ts";
import { Icon } from "./ui/icon.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select.tsx";

export function Menu({
  label,
  value,
  options,
  onChange,
  align = "start",
  disabled,
  className,
}: {
  /** What is being chosen, for screen readers. */
  label: string;
  value: string;
  /** `detail` is said beside the label in the list only, not on the button. */
  options: { value: string; label: string; detail?: string }[];
  onChange: (value: string) => void;
  align?: "start" | "end";
  disabled?: boolean;
  /** The button's look. */
  className?: string;
}) {
  return (
    <Select
      value={value}
      items={options}
      disabled={disabled}
      onValueChange={(v) => v !== null && v !== value && onChange(v)}
    >
      <SelectTrigger
        size="lg"
        aria-label={label}
        className={cn(
          "focus-ring min-w-0 gap-1.5 border-transparent! shadow-none! [&>[data-slot=select-icon]]:hidden",
          className,
        )}
      >
        <SelectValue />
        <Icon
          name="chevron-down"
          className="size-3.5 shrink-0 text-muted-foreground"
        />
      </SelectTrigger>
      <SelectContent
        side="bottom"
        align={align}
        sideOffset={8}
        className="anim-menu min-w-52 rounded-xl! border-transparent! shadow-ui-lg [&>[data-slot=select-list]]:max-h-(--available-height) [&>[data-slot=select-list]]:p-1.5"
      >
        {options.map((o) => (
          <SelectItem
            key={o.value}
            value={o.value}
            className="h-11 rounded-lg pr-10 pl-3 text-base font-medium data-highlighted:bg-muted [&_[data-slot=select-item-indicator]]:right-3.5"
          >
            {o.detail ? (
              <>
                <span className="min-w-18">{o.label}</span>
                <span className="text-muted-foreground">{o.detail}</span>
              </>
            ) : (
              o.label
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
