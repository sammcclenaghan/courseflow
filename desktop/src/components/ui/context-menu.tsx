import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

const itemClass =
  'relative flex h-control-sm cursor-default items-center gap-2 rounded-md px-2 text-sm outline-none select-none transition-colors duration-150 data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-(--disabled-opacity) [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground data-highlighted:[&_svg]:text-accent-foreground'

const indicatorClass =
  'anim-toggle flex items-center justify-center data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-50 data-ending-style:opacity-0'

export const ContextMenu = BaseContextMenu.Root
export const ContextMenuSubmenu = BaseContextMenu.SubmenuRoot

export type ContextMenuTriggerProps = Omit<BaseContextMenu.Trigger.Props, 'className'> & { className?: string }

export function ContextMenuTrigger({ className, ...props }: ContextMenuTriggerProps) {
  return <BaseContextMenu.Trigger data-slot="context-menu-trigger" className={cn('select-none', className)} {...props} />
}

type Placement = Pick<BaseContextMenu.Positioner.Props, 'side' | 'align' | 'sideOffset' | 'alignOffset'>

export type ContextMenuContentProps = Omit<BaseContextMenu.Popup.Props, 'className'> & Placement & { className?: string }

export function ContextMenuContent({ className, side, align, sideOffset, alignOffset, ...props }: ContextMenuContentProps) {
  return (
    <BaseContextMenu.Portal>
      <BaseContextMenu.Positioner
        data-slot="context-menu-positioner"
        className="z-50 outline-none"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
      >
        <BaseContextMenu.Popup
          data-slot="context-menu-content"
          className={cn(
            'surface-popover anim-pop max-h-(--available-height) min-w-48 overflow-y-auto p-1 text-sm outline-none',
            className,
          )}
          {...props}
        />
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  )
}

// Submenus open to the side and line their first item up with the trigger row.
export function ContextMenuSubmenuContent({ sideOffset = 2, alignOffset = -5, ...props }: ContextMenuContentProps) {
  return <ContextMenuContent sideOffset={sideOffset} alignOffset={alignOffset} {...props} />
}

export type ContextMenuItemProps = Omit<BaseContextMenu.Item.Props, 'className'> & {
  className?: string
  variant?: 'default' | 'destructive'
}

export function ContextMenuItem({ className, variant = 'default', ...props }: ContextMenuItemProps) {
  return (
    <BaseContextMenu.Item
      data-slot="context-menu-item"
      data-variant={variant}
      className={cn(
        itemClass,
        variant === 'destructive' &&
          'text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive [&_svg]:text-destructive data-highlighted:[&_svg]:text-destructive',
        className,
      )}
      {...props}
    />
  )
}

export function ContextMenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="context-menu-shortcut"
      className={cn('ml-auto pl-4 text-xs tracking-wide text-muted-foreground', className)}
      {...props}
    />
  )
}

export type ContextMenuSeparatorProps = Omit<BaseContextMenu.Separator.Props, 'className'> & { className?: string }

export function ContextMenuSeparator({ className, ...props }: ContextMenuSeparatorProps) {
  return (
    <BaseContextMenu.Separator
      data-slot="context-menu-separator"
      className={cn('-mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  )
}

export type ContextMenuGroupProps = Omit<BaseContextMenu.Group.Props, 'className'> & { className?: string }

export function ContextMenuGroup({ className, ...props }: ContextMenuGroupProps) {
  return <BaseContextMenu.Group data-slot="context-menu-group" className={className} {...props} />
}

export type ContextMenuGroupLabelProps = Omit<BaseContextMenu.GroupLabel.Props, 'className'> & { className?: string }

export function ContextMenuGroupLabel({ className, ...props }: ContextMenuGroupLabelProps) {
  return (
    <BaseContextMenu.GroupLabel
      data-slot="context-menu-group-label"
      className={cn('px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  )
}

export type ContextMenuCheckboxItemProps = Omit<BaseContextMenu.CheckboxItem.Props, 'className'> & { className?: string }

export function ContextMenuCheckboxItem({ className, children, ...props }: ContextMenuCheckboxItemProps) {
  return (
    <BaseContextMenu.CheckboxItem
      data-slot="context-menu-checkbox-item"
      className={cn(itemClass, 'pl-8', className)}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-4 items-center justify-center">
        <BaseContextMenu.CheckboxItemIndicator data-slot="context-menu-checkbox-item-indicator" className={indicatorClass}>
          <Icon name="check" className="size-4 text-current!" />
        </BaseContextMenu.CheckboxItemIndicator>
      </span>
      {children}
    </BaseContextMenu.CheckboxItem>
  )
}

export type ContextMenuRadioGroupProps = Omit<BaseContextMenu.RadioGroup.Props, 'className'> & { className?: string }

export function ContextMenuRadioGroup({ className, ...props }: ContextMenuRadioGroupProps) {
  return <BaseContextMenu.RadioGroup data-slot="context-menu-radio-group" className={className} {...props} />
}

export type ContextMenuRadioItemProps = Omit<BaseContextMenu.RadioItem.Props, 'className'> & { className?: string }

export function ContextMenuRadioItem({ className, children, ...props }: ContextMenuRadioItemProps) {
  return (
    <BaseContextMenu.RadioItem data-slot="context-menu-radio-item" className={cn(itemClass, 'pl-8', className)} {...props}>
      <span className="pointer-events-none absolute left-2 flex size-4 items-center justify-center">
        <BaseContextMenu.RadioItemIndicator data-slot="context-menu-radio-item-indicator" className={indicatorClass}>
          <span className="size-1.5 rounded-pill bg-current" />
        </BaseContextMenu.RadioItemIndicator>
      </span>
      {children}
    </BaseContextMenu.RadioItem>
  )
}

export type ContextMenuSubmenuTriggerProps = Omit<BaseContextMenu.SubmenuTrigger.Props, 'className'> & { className?: string }

export function ContextMenuSubmenuTrigger({ className, children, ...props }: ContextMenuSubmenuTriggerProps) {
  return (
    <BaseContextMenu.SubmenuTrigger
      data-slot="context-menu-submenu-trigger"
      className={cn(itemClass, 'data-popup-open:bg-accent data-popup-open:text-accent-foreground', className)}
      {...props}
    >
      {children}
      <Icon name="chevron-right" className="ml-auto size-4" />
    </BaseContextMenu.SubmenuTrigger>
  )
}
