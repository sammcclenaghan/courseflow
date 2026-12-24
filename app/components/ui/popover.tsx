import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "../../cn.ts";
import type { Styled } from "./styled.ts";

export const Popover = BasePopover.Root;

export type PopoverTriggerProps = Styled<BasePopover.Trigger.Props>;

export function PopoverTrigger({ className, ...props }: PopoverTriggerProps) {
  return (
    <BasePopover.Trigger
      data-slot="popover-trigger"
      className={cn("focus-ring", className)}
      {...props}
    />
  );
}

type Placement = Pick<
  BasePopover.Positioner.Props,
  "side" | "align" | "sideOffset" | "alignOffset"
>;

export type PopoverContentProps = Styled<BasePopover.Popup.Props> & Placement;

export function PopoverContent({
  className,
  side,
  align = "center",
  sideOffset = 6,
  alignOffset,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        data-slot="popover-positioner"
        className="z-50 outline-none"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
      >
        <BasePopover.Popup
          data-slot="popover-content"
          className={cn(
            "surface-popover anim-pop flex w-72 max-w-(--available-width) flex-col gap-3 p-4 text-sm outline-none",
            className,
          )}
          {...props}
        />
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

export function PopoverHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      className={cn("flex flex-col gap-1", className)}
      {...props}
    />
  );
}

export type PopoverTitleProps = Styled<BasePopover.Title.Props>;

export function PopoverTitle({ className, ...props }: PopoverTitleProps) {
  return (
    <BasePopover.Title
      data-slot="popover-title"
      className={cn("text-sm font-strong tracking-tight", className)}
      {...props}
    />
  );
}

export type PopoverDescriptionProps = Styled<BasePopover.Description.Props>;

export function PopoverDescription({
  className,
  ...props
}: PopoverDescriptionProps) {
  return (
    <BasePopover.Description
      data-slot="popover-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export type PopoverCloseProps = Styled<BasePopover.Close.Props>;

export function PopoverClose({ className, ...props }: PopoverCloseProps) {
  return (
    <BasePopover.Close
      data-slot="popover-close"
      className={cn("focus-ring", className)}
      {...props}
    />
  );
}
