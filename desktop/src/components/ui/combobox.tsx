import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export const Combobox = BaseCombobox.Root
export const ComboboxCollection = BaseCombobox.Collection

export type ComboboxLabelProps = Omit<BaseCombobox.Label.Props, 'className'> & { className?: string }

export function ComboboxLabel({ className, ...props }: ComboboxLabelProps) {
  return <BaseCombobox.Label data-slot="combobox-label" className={cn('text-sm font-medium', className)} {...props} />
}

export type ComboboxInputProps = Omit<BaseCombobox.Input.Props, 'className'> & {
  className?: string
  /** Classes for the input itself (className styles the surrounding box). */
  inputClassName?: string
  /** Show a clear button while a value is selected. */
  showClear?: boolean
  /** Show the chevron button that toggles the list. */
  showTrigger?: boolean
}

const iconButtonClass =
  'interactive focus-ring flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground'

// Input box: the input plus optional clear and toggle buttons, styled as one field.
export function ComboboxInput({ className, inputClassName, showClear = false, showTrigger = true, ...props }: ComboboxInputProps) {
  return (
    <BaseCombobox.InputGroup
      data-slot="combobox-input-group"
      className={cn('surface-input flex h-control-md w-full items-center gap-0.5 pr-1.5', className)}
    >
      <BaseCombobox.Input
        data-slot="combobox-input"
        className={cn(
          'h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground',
          inputClassName,
        )}
        {...props}
      />
      {showClear && (
        <BaseCombobox.Clear data-slot="combobox-clear" aria-label="Clear selection" className={iconButtonClass}>
          <Icon name="x" className="size-3.5" />
        </BaseCombobox.Clear>
      )}
      {showTrigger && (
        <BaseCombobox.Trigger data-slot="combobox-trigger" aria-label="Open list" className={iconButtonClass}>
          <Icon name="chevrons-up-down" className="size-4" />
        </BaseCombobox.Trigger>
      )}
    </BaseCombobox.InputGroup>
  )
}

type Placement = Pick<BaseCombobox.Positioner.Props, 'side' | 'align' | 'sideOffset' | 'alignOffset'>

export type ComboboxContentProps = Omit<BaseCombobox.Popup.Props, 'className'> & Placement & { className?: string }

export function ComboboxContent({ className, side, align = 'start', sideOffset = 6, alignOffset, ...props }: ComboboxContentProps) {
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner
        data-slot="combobox-positioner"
        className="z-50 outline-none"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
      >
        <BaseCombobox.Popup
          data-slot="combobox-content"
          className={cn(
            'surface-popover anim-pop w-(--anchor-width) max-w-(--available-width) overflow-hidden text-sm outline-none',
            className,
          )}
          {...props}
        />
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  )
}

export type ComboboxListProps = Omit<BaseCombobox.List.Props, 'className'> & { className?: string }

export function ComboboxList({ className, ...props }: ComboboxListProps) {
  return (
    <BaseCombobox.List
      data-slot="combobox-list"
      className={cn(
        'max-h-[min(20rem,var(--available-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 outline-none data-empty:p-0',
        className,
      )}
      {...props}
    />
  )
}

export type ComboboxEmptyProps = Omit<BaseCombobox.Empty.Props, 'className'> & { className?: string }

// Base UI keeps this mounted for screen reader announcements; it collapses when it has no children.
export function ComboboxEmpty({ className, ...props }: ComboboxEmptyProps) {
  return (
    <BaseCombobox.Empty
      data-slot="combobox-empty"
      className={cn('px-3 py-6 text-center text-sm text-muted-foreground empty:p-0', className)}
      {...props}
    />
  )
}

export type ComboboxItemProps = Omit<BaseCombobox.Item.Props, 'className'> & { className?: string }

export function ComboboxItem({ className, children, ...props }: ComboboxItemProps) {
  return (
    <BaseCombobox.Item
      data-slot="combobox-item"
      className={cn(
        'relative flex h-control-sm cursor-default items-center gap-2 rounded-md pr-8 pl-2 text-sm outline-none select-none transition-colors duration-150 data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-(--disabled-opacity) [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    >
      {children}
      <BaseCombobox.ItemIndicator
        data-slot="combobox-item-indicator"
        className="anim-toggle absolute right-2 flex items-center justify-center data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-50 data-ending-style:opacity-0"
      >
        <Icon name="check" className="size-4" />
      </BaseCombobox.ItemIndicator>
    </BaseCombobox.Item>
  )
}

export type ComboboxGroupProps = Omit<BaseCombobox.Group.Props, 'className'> & { className?: string }

export function ComboboxGroup({ className, ...props }: ComboboxGroupProps) {
  return <BaseCombobox.Group data-slot="combobox-group" className={className} {...props} />
}

export type ComboboxGroupLabelProps = Omit<BaseCombobox.GroupLabel.Props, 'className'> & { className?: string }

export function ComboboxGroupLabel({ className, ...props }: ComboboxGroupLabelProps) {
  return (
    <BaseCombobox.GroupLabel
      data-slot="combobox-group-label"
      className={cn('px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  )
}

export type ComboboxSeparatorProps = Omit<BaseCombobox.Separator.Props, 'className'> & { className?: string }

export function ComboboxSeparator({ className, ...props }: ComboboxSeparatorProps) {
  return (
    <BaseCombobox.Separator data-slot="combobox-separator" className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />
  )
}
