import { ListboxPreview as BaseListbox } from '@base-ui/react/listbox'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

// Always-visible list of options. Prefer Select in forms: Listbox doesn't submit with a form.
export const Listbox = BaseListbox.Root

export type ListboxLabelProps = Omit<BaseListbox.Label.Props, 'className'> & { className?: string }

export function ListboxLabel({ className, ...props }: ListboxLabelProps) {
  return <BaseListbox.Label data-slot="listbox-label" className={cn('cursor-default text-sm font-medium', className)} {...props} />
}

export type ListboxListProps = Omit<BaseListbox.List.Props, 'className'> & { className?: string }

export function ListboxList({ className, ...props }: ListboxListProps) {
  return (
    <BaseListbox.List
      data-slot="listbox-list"
      className={cn('surface-input max-h-72 w-full scroll-py-1 overflow-y-auto overscroll-contain p-1 text-sm outline-none', className)}
      {...props}
    />
  )
}

export type ListboxItemProps = Omit<BaseListbox.Item.Props, 'className'> & { className?: string }

export function ListboxItem({ className, children, ...props }: ListboxItemProps) {
  return (
    <BaseListbox.Item
      data-slot="listbox-item"
      className={cn(
        'relative flex h-control-sm cursor-default items-center gap-2 rounded-md pr-8 pl-2 text-sm outline-none select-none transition-colors duration-150 hover:bg-accent hover:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-(--disabled-opacity) [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    >
      {children}
      <BaseListbox.ItemIndicator
        data-slot="listbox-item-indicator"
        className="anim-toggle absolute right-2 flex items-center justify-center data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-50 data-ending-style:opacity-0"
      >
        <Icon name="check" className="size-4" />
      </BaseListbox.ItemIndicator>
    </BaseListbox.Item>
  )
}

export type ListboxGroupProps = Omit<BaseListbox.Group.Props, 'className'> & { className?: string }

export function ListboxGroup({ className, ...props }: ListboxGroupProps) {
  return <BaseListbox.Group data-slot="listbox-group" className={className} {...props} />
}

export type ListboxGroupLabelProps = Omit<BaseListbox.GroupLabel.Props, 'className'> & { className?: string }

export function ListboxGroupLabel({ className, ...props }: ListboxGroupLabelProps) {
  return (
    <BaseListbox.GroupLabel
      data-slot="listbox-group-label"
      className={cn('px-2 pt-1.5 pb-1 text-xs font-medium text-muted-foreground', className)}
      {...props}
    />
  )
}
