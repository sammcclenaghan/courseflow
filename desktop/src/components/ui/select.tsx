import type { ReactNode } from 'react'
import { Select as BaseSelect } from '@base-ui/react/select'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export const Select = BaseSelect.Root
/** Wrap a Select in this, then pass SelectFilter (and SelectEmpty) to SelectContent's `header`, to filter its items. */
export const SelectFilterProvider = BaseSelect.FilterProvider

export type SelectLabelProps = Omit<BaseSelect.Label.Props, 'className'> & { className?: string }

export function SelectLabel({ className, ...props }: SelectLabelProps) {
  return <BaseSelect.Label data-slot="select-label" className={cn('text-sm font-medium', className)} {...props} />
}

export type SelectTriggerProps = Omit<BaseSelect.Trigger.Props, 'className'> & {
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

const triggerSizes = { sm: 'h-control-sm px-2.5', md: 'h-control-md px-3', lg: 'h-control-lg px-3.5 text-base' } as const

export function SelectTrigger({ className, size = 'md', children, ...props }: SelectTriggerProps) {
  return (
    <BaseSelect.Trigger
      data-slot="select-trigger"
      className={cn(
        'surface-input flex min-w-40 cursor-pointer items-center justify-between gap-2 text-sm whitespace-nowrap select-none data-disabled:cursor-not-allowed',
        triggerSizes[size],
        className,
      )}
      {...props}
    >
      {children}
      <BaseSelect.Icon data-slot="select-icon" className="flex shrink-0 text-muted-foreground">
        <Icon name="chevrons-up-down" className="size-4" />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  )
}

export type SelectValueProps = Omit<BaseSelect.Value.Props, 'className'> & { className?: string }

export function SelectValue({ className, ...props }: SelectValueProps) {
  return (
    <BaseSelect.Value
      data-slot="select-value"
      className={cn('min-w-0 truncate data-placeholder:text-muted-foreground', className)}
      {...props}
    />
  )
}

type Placement = Pick<BaseSelect.Positioner.Props, 'side' | 'align' | 'sideOffset' | 'alignOffset' | 'alignItemWithTrigger'>

export type SelectContentProps = Omit<BaseSelect.Popup.Props, 'className'> &
  Placement & {
    className?: string
    /** Rendered above the list, e.g. <SelectFilter /> and <SelectEmpty />. */
    header?: ReactNode
  }

export function SelectContent({
  className,
  children,
  side,
  align = 'start',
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
          className={cn('surface-popover anim-pop min-w-(--anchor-width) overflow-hidden text-sm outline-none', className)}
          {...props}
        >
          {header}
          <BaseSelect.List data-slot="select-list" className="max-h-[min(20rem,var(--available-height))] scroll-py-1 overflow-y-auto p-1">
            {children}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  )
}

export type SelectItemProps = Omit<BaseSelect.Item.Props, 'className'> & { className?: string }

export function SelectItem({ className, children, ...props }: SelectItemProps) {
  return (
    <BaseSelect.Item
      data-slot="select-item"
      className={cn(
        'relative flex h-control-sm cursor-default items-center gap-2 rounded-md pr-8 pl-2 text-sm outline-none select-none transition-colors duration-150 data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-(--disabled-opacity) [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    >
      <BaseSelect.ItemText data-slot="select-item-text" className="flex min-w-0 items-center gap-2 truncate">
        {children}
      </BaseSelect.ItemText>
      <BaseSelect.ItemIndicator
        data-slot="select-item-indicator"
        className="anim-toggle absolute right-2 flex items-center justify-center data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-50 data-ending-style:opacity-0"
      >
        <Icon name="check" className="size-4" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  )
}

export type SelectGroupProps = Omit<BaseSelect.Group.Props, 'className'> & { className?: string }

export function SelectGroup({ className, ...props }: SelectGroupProps) {
  return <BaseSelect.Group data-slot="select-group" className={className} {...props} />
}

export type SelectGroupLabelProps = Omit<BaseSelect.GroupLabel.Props, 'className'> & { className?: string }

export function SelectGroupLabel({ className, ...props }: SelectGroupLabelProps) {
  return (
    <BaseSelect.GroupLabel
      data-slot="select-group-label"
      className={cn('px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  )
}

export type SelectSeparatorProps = Omit<BaseSelect.Separator.Props, 'className'> & { className?: string }

export function SelectSeparator({ className, ...props }: SelectSeparatorProps) {
  return <BaseSelect.Separator data-slot="select-separator" className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />
}

export type SelectFilterProps = Omit<BaseSelect.Input.Props, 'className'> & {
  className?: string
  /** Classes for the input itself (className styles the surrounding row). */
  inputClassName?: string
}

// Search row at the top of a filterable select's popup, with a clear button while it has text.
export function SelectFilter({ className, inputClassName, ...props }: SelectFilterProps) {
  return (
    <div
      data-slot="select-filter"
      className={cn('flex h-control-md items-center gap-2 border-b-(length:--border-width) border-border pr-1.5 pl-3 text-muted-foreground', className)}
    >
      <Icon name="search" className="size-4" />
      <BaseSelect.Input
        data-slot="select-filter-input"
        className={cn('h-full min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground', inputClassName)}
        {...props}
      />
      <BaseSelect.Clear
        data-slot="select-filter-clear"
        className="interactive flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground"
      >
        <Icon name="x" className="size-3.5" />
      </BaseSelect.Clear>
    </div>
  )
}

export type SelectEmptyProps = Omit<BaseSelect.Empty.Props, 'className'> & { className?: string }

// Shown only while the filter matches no items.
export function SelectEmpty({ className, ...props }: SelectEmptyProps) {
  return <BaseSelect.Empty data-slot="select-empty" className={cn('px-3 py-6 text-center text-sm text-muted-foreground', className)} {...props} />
}
