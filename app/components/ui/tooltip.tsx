import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { cn } from "../../cn.ts";
import type { Styled } from "./styled.ts";

export const TooltipProvider = BaseTooltip.Provider;
export const Tooltip = BaseTooltip.Root;

export type TooltipTriggerProps = Styled<BaseTooltip.Trigger.Props>;

export function TooltipTrigger({ className, ...props }: TooltipTriggerProps) {
  return (
    <BaseTooltip.Trigger
      data-slot="tooltip-trigger"
      className={cn("focus-ring", className)}
      {...props}
    />
  );
}

type Placement = Pick<
  BaseTooltip.Positioner.Props,
  "side" | "align" | "sideOffset" | "alignOffset"
>;

export type TooltipContentProps = Styled<BaseTooltip.Popup.Props> & Placement;

export function TooltipContent({
  className,
  children,
  side,
  align,
  sideOffset = 8,
  alignOffset,
  ...props
}: TooltipContentProps) {
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        data-slot="tooltip-positioner"
        className="z-50"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
      >
        <BaseTooltip.Popup
          data-slot="tooltip-content"
          className={cn(
            "anim-pop relative rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background shadow-ui-md data-instant:transition-none",
            className,
          )}
          {...props}
        >
          {children}
          <BaseTooltip.Arrow
            data-slot="tooltip-arrow"
            className="size-2 rotate-45 rounded-[1px] bg-foreground data-[side=bottom]:-top-1 data-[side=left]:-right-1 data-[side=right]:-left-1 data-[side=top]:-bottom-1"
          />
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  );
}
