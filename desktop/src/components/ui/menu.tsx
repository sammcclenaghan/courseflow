import { Menu as BaseMenu } from '@base-ui/react/menu'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

const itemClass =
  'relative flex h-control-sm cursor-default items-center gap-2 rounded-md px-2 text-sm outline-none select-none transition-colors duration-150 data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-(--disabled-opacity) [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground data-highlighted:[&_svg]:text-accent-foreground'

const indicatorClass =
  'anim-toggle flex items-center justify-center data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-50 data-ending-style:opacity-0'

export const Menu = BaseMenu.Root
export const MenuSubmenu = BaseMenu.SubmenuRoot

export type MenuTriggerProps = Omit<BaseMenu.Trigger.Props, 'className'> & { className?: string }

export function MenuTrigger({ className, ...props }: MenuTriggerProps) {
  return <BaseMenu.Trigger data-slot="menu-trigger" className={cn('focus-ring', className)} {...props} />
}

type Placement = Pick<BaseMenu.Positioner.Props, 'side' | 'align' | 'sideOffset' | 'alignOffset'>

export type MenuContentProps = Omit<BaseMenu.Popup.Props, 'className'> & Placement & { className?: string }

export function MenuContent({ className, side, align = 'start', sideOffset = 6, alignOffset, ...props }: MenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner
        data-slot="menu-positioner"
        className="z-50 outline-none"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
      >
        <BaseMenu.Popup
          data-slot="menu-content"
          className={cn(
            'surface-popover anim-pop max-h-(--available-height) min-w-48 overflow-y-auto p-1 text-sm outline-none',
            className,
          )}
          {...props}
        />
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  )
}

// Submenus open to the side and line their first item up with the trigger row.
export function MenuSubmenuContent({ sideOffset = 2, alignOffset = -5, ...props }: MenuContentProps) {
  return <MenuContent sideOffset={sideOffset} alignOffset={alignOffset} {...props} />
}

export type MenuItemProps = Omit<BaseMenu.Item.Props, 'className'> & {
  className?: string
  variant?: 'default' | 'destructive'
}

export function MenuItem({ className, variant = 'default', ...props }: MenuItemProps) {
  return (
    <BaseMenu.Item
      data-slot="menu-item"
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

export function MenuShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="menu-shortcut"
      className={cn('ml-auto pl-4 text-xs tracking-wide text-muted-foreground', className)}
      {...props}
    />
  )
}

export type MenuSeparatorProps = Omit<BaseMenu.Separator.Props, 'className'> & { className?: string }

export function MenuSeparator({ className, ...props }: MenuSeparatorProps) {
  return <BaseMenu.Separator data-slot="menu-separator" className={cn('-mx-1 my-1 h-px bg-border', className)} {...props} />
}

export type MenuGroupProps = Omit<BaseMenu.Group.Props, 'className'> & { className?: string }

export function MenuGroup({ className, ...props }: MenuGroupProps) {
  return <BaseMenu.Group data-slot="menu-group" className={className} {...props} />
}

export type MenuGroupLabelProps = Omit<BaseMenu.GroupLabel.Props, 'className'> & { className?: string }

export function MenuGroupLabel({ className, ...props }: MenuGroupLabelProps) {
  return (
    <BaseMenu.GroupLabel
      data-slot="menu-group-label"
      className={cn('px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  )
}

export type MenuCheckboxItemProps = Omit<BaseMenu.CheckboxItem.Props, 'className'> & { className?: string }

export function MenuCheckboxItem({ className, children, ...props }: MenuCheckboxItemProps) {
  return (
    <BaseMenu.CheckboxItem data-slot="menu-checkbox-item" className={cn(itemClass, 'pl-8', className)} {...props}>
      <span className="pointer-events-none absolute left-2 flex size-4 items-center justify-center">
        <BaseMenu.CheckboxItemIndicator data-slot="menu-checkbox-item-indicator" className={indicatorClass}>
          <Icon name="check" className="size-4 text-current!" />
        </BaseMenu.CheckboxItemIndicator>
      </span>
      {children}
    </BaseMenu.CheckboxItem>
  )
}

export type MenuRadioGroupProps = Omit<BaseMenu.RadioGroup.Props, 'className'> & { className?: string }

export function MenuRadioGroup({ className, ...props }: MenuRadioGroupProps) {
  return <BaseMenu.RadioGroup data-slot="menu-radio-group" className={className} {...props} />
}

export type MenuRadioItemProps = Omit<BaseMenu.RadioItem.Props, 'className'> & { className?: string }

export function MenuRadioItem({ className, children, ...props }: MenuRadioItemProps) {
  return (
    <BaseMenu.RadioItem data-slot="menu-radio-item" className={cn(itemClass, 'pl-8', className)} {...props}>
      <span className="pointer-events-none absolute left-2 flex size-4 items-center justify-center">
        <BaseMenu.RadioItemIndicator data-slot="menu-radio-item-indicator" className={indicatorClass}>
          <span className="size-1.5 rounded-pill bg-current" />
        </BaseMenu.RadioItemIndicator>
      </span>
      {children}
    </BaseMenu.RadioItem>
  )
}

export type MenuSubmenuTriggerProps = Omit<BaseMenu.SubmenuTrigger.Props, 'className'> & { className?: string }

export function MenuSubmenuTrigger({ className, children, ...props }: MenuSubmenuTriggerProps) {
  return (
    <BaseMenu.SubmenuTrigger
      data-slot="menu-submenu-trigger"
      className={cn(itemClass, 'data-popup-open:bg-accent data-popup-open:text-accent-foreground', className)}
      {...props}
    >
      {children}
      <Icon name="chevron-right" className="ml-auto size-4" />
    </BaseMenu.SubmenuTrigger>
  )
}
