import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { cn } from "../../cn.ts";
import type { Styled } from "./styled.ts";

export function ScrollArea({
  className,
  children,
  ...props
}: Styled<BaseScrollArea.Root.Props>) {
  return (
    <BaseScrollArea.Root
      data-slot="scroll-area"
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <BaseScrollArea.Viewport
        data-slot="scroll-area-viewport"
        className="focus-ring size-full overscroll-contain rounded-[inherit]"
      >
        {children}
      </BaseScrollArea.Viewport>
      <ScrollBar orientation="vertical" />
      <ScrollBar orientation="horizontal" />
      <BaseScrollArea.Corner data-slot="scroll-area-corner" />
    </BaseScrollArea.Root>
  );
}

export function ScrollBar({
  className,
  ...props
}: Styled<BaseScrollArea.Scrollbar.Props>) {
  return (
    <BaseScrollArea.Scrollbar
      data-slot="scroll-area-scrollbar"
      className={cn(
        "pointer-events-none flex touch-none p-0.5 opacity-0 transition-opacity duration-150 select-none data-hovering:pointer-events-auto data-hovering:opacity-100 data-scrolling:pointer-events-auto data-scrolling:opacity-100 data-scrolling:duration-0 data-[orientation=horizontal]:h-2.5 data-[orientation=vertical]:w-2.5",
        className,
      )}
      {...props}
    >
      <BaseScrollArea.Thumb
        data-slot="scroll-area-thumb"
        className="rounded-pill bg-foreground/20 transition-colors duration-150 hover:bg-foreground/35 data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
      />
    </BaseScrollArea.Scrollbar>
  );
}
