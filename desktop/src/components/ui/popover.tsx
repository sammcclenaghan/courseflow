import { Popover as BasePopover } from '@base-ui/react/popover'
import { cn } from '@/lib/utils'

export const Popover = BasePopover.Root

export type PopoverTriggerProps = Omit<BasePopover.Trigger.Props, 'className'> & { className?: string }

export function PopoverTrigger({ className, ...props }: PopoverTriggerProps) {
  return <BasePopover.Trigger data-slot="popover-trigger" className={cn('focus-ring', className)} {...props} />
}

type Placement = Pick<BasePopover.Positioner.Props, 'side' | 'align' | 'sideOffset' | 'alignOffset'>

export type PopoverContentProps = Omit<BasePopover.Popup.Props, 'className'> & Placement & { className?: string }

export function PopoverContent({ className, side, align = 'center', sideOffset = 6, alignOffset, ...props }: PopoverContentProps) {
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
          className={cn('surface-popover anim-pop flex w-72 max-w-(--available-width) flex-col gap-3 p-4 text-sm outline-none', className)}
          {...props}
        />
      </BasePopover.Positioner>
    </BasePopover.Portal>
  )
}

export function PopoverHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="popover-header" className={cn('flex flex-col gap-1', className)} {...props} />
}

export type PopoverTitleProps = Omit<BasePopover.Title.Props, 'className'> & { className?: string }

export function PopoverTitle({ className, ...props }: PopoverTitleProps) {
  return <BasePopover.Title data-slot="popover-title" className={cn('text-sm font-strong tracking-tight', className)} {...props} />
}

export type PopoverDescriptionProps = Omit<BasePopover.Description.Props, 'className'> & { className?: string }

export function PopoverDescription({ className, ...props }: PopoverDescriptionProps) {
  return (
    <BasePopover.Description
      data-slot="popover-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export type PopoverCloseProps = Omit<BasePopover.Close.Props, 'className'> & { className?: string }

export function PopoverClose({ className, ...props }: PopoverCloseProps) {
  return <BasePopover.Close data-slot="popover-close" className={cn('focus-ring', className)} {...props} />
}
