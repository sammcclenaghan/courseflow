import { Select as BaseSelect } from "@base-ui/react/select";
import type { ReactNode } from "preact/compat";
import { cn } from "../../cn.ts";
import { Icon } from "./icon.tsx";
import type { Styled } from "./styled.ts";

/**
 * Base UI's Select. On preact/compat a pointer-opened popup ends up holding focus itself, where on React its
 * highlighted (selected) item does, and arrow keys then start from the top: once it has opened, hand the focus on.
 */
export function Select<Value>(props: BaseSelect.Root.Props<Value>) {
  return (
    <BaseSelect.Root
      {...props}
      onOpenChange={(open, details) => {
        props.onOpenChange?.(open, details);
        if (open)
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const at = document.activeElement;
              if (at?.matches("[data-slot=select-content]"))
                at.querySelector<HTMLElement>("[data-highlighted]")?.focus();
            }),
          );
      }}
    />
  );
}

export type SelectLabelProps = Styled<BaseSelect.Label.Props>;

export function SelectLabel({ className, ...props }: SelectLabelProps) {
  return (
    <BaseSelect.Label
      data-slot="select-label"
      className={cn("text-sm font-medium", className)}
      {...props}
    />
  );
}

export type SelectTriggerProps = Styled<BaseSelect.Trigger.Props> & {
  className?: string;
  size?: "sm" | "md" | "lg";
};

const triggerSizes = {
  sm: "h-control-sm px-2.5",
  md: "h-control-md px-3",
  lg: "h-control-lg px-3.5 text-base",
} as const;

export function SelectTrigger({
  className,
  size = "md",
  children,
  ...props
}: SelectTriggerProps) {
  return (
    <BaseSelect.Trigger
      data-slot="select-trigger"
      className={cn(
        "surface-input flex min-w-40 cursor-pointer items-center justify-between gap-2 text-sm whitespace-nowrap select-none data-disabled:cursor-not-allowed",
        triggerSizes[size],
        className,
      )}
      {...props}
    >
      {children}
      <BaseSelect.Icon
        data-slot="select-icon"
        className="flex shrink-0 text-muted-foreground"
      >
        <Icon name="chevrons-up-down" className="size-4" />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );
}

export type SelectValueProps = Styled<BaseSelect.Value.Props>;

export function SelectValue({ className, ...props }: SelectValueProps) {
  return (
    <BaseSelect.Value
      data-slot="select-value"
      className={cn(
        "min-w-0 truncate data-placeholder:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

type Placement = Pick<
  BaseSelect.Positioner.Props,
  "side" | "align" | "sideOffset" | "alignOffset" | "alignItemWithTrigger"
>;

export type SelectContentProps = Styled<BaseSelect.Popup.Props> &
  Placement & {
    className?: string;
    /** Rendered above the list. */
    header?: ReactNode;
  };

export function SelectContent({
  className,
  children,
  side,
  align = "start",
  sideOffset = 6,
  alignOffset,
  alignItemWithTrigger = false,
  header,
  ...props
}: SelectContentProps) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        data-slot="select-positioner"
        className="z-50 outline-none"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
      >
        <BaseSelect.Popup
          data-slot="select-content"
          className={cn(
            "surface-popover anim-pop min-w-(--anchor-width) overflow-hidden text-sm outline-none",
            className,
          )}
          {...props}
        >
          {header}
          <BaseSelect.List
            data-slot="select-list"
            className="max-h-[min(20rem,var(--available-height))] scroll-py-1 overflow-y-auto p-1"
          >
            {children}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

export type SelectItemProps = Styled<BaseSelect.Item.Props>;

export function SelectItem({ className, children, ...props }: SelectItemProps) {
  return (
    <BaseSelect.Item
      data-slot="select-item"
      className={cn(
        "relative flex h-control-sm cursor-default items-center gap-2 rounded-md pr-8 pl-2 text-sm outline-none select-none transition-colors duration-150 data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-(--disabled-opacity) [&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      <BaseSelect.ItemText
        data-slot="select-item-text"
        className="flex min-w-0 items-center gap-2 truncate"
      >
        {children}
      </BaseSelect.ItemText>
      <BaseSelect.ItemIndicator
        data-slot="select-item-indicator"
        className="anim-toggle absolute right-2 flex items-center justify-center data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-50 data-ending-style:opacity-0"
      >
        <Icon name="check" className="size-4" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );
}

export type SelectGroupProps = Styled<BaseSelect.Group.Props>;

export function SelectGroup({ className, ...props }: SelectGroupProps) {
  return (
    <BaseSelect.Group
      data-slot="select-group"
      className={className}
      {...props}
    />
  );
}

export type SelectGroupLabelProps = Styled<BaseSelect.GroupLabel.Props>;

export function SelectGroupLabel({
  className,
  ...props
}: SelectGroupLabelProps) {
  return (
    <BaseSelect.GroupLabel
      data-slot="select-group-label"
      className={cn(
        "px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export type SelectSeparatorProps = Styled<BaseSelect.Separator.Props>;

export function SelectSeparator({ className, ...props }: SelectSeparatorProps) {
  return (
    <BaseSelect.Separator
      data-slot="select-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}
