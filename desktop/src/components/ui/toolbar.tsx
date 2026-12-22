import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar'
import { cn } from '@/lib/utils'
import { buttonClass } from './button'

type WithClass<P> = Omit<P, 'className'> & { className?: string }

export function Toolbar({ className, ...props }: WithClass<BaseToolbar.Root.Props>) {
  return (
    <BaseToolbar.Root
      data-slot="toolbar"
      className={cn(
        'flex w-fit items-center gap-1 rounded-lg border-ui border-border bg-background p-1 shadow-ui-sm data-[orientation=vertical]:flex-col',
        className,
      )}
      {...props}
    />
  )
}

export function ToolbarButton({ className, ...props }: WithClass<BaseToolbar.Button.Props>) {
  return (
    <BaseToolbar.Button
      data-slot="toolbar-button"
      className={buttonClass({
        variant: 'ghost',
        size: 'sm',
        className: cn(
          'min-w-control-sm rounded-md px-2 text-muted-foreground',
          'data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary-hover data-pressed:hover:text-primary-foreground',
          className,
        ),
      })}
      {...props}
    />
  )
}

export function ToolbarGroup({ className, ...props }: WithClass<BaseToolbar.Group.Props>) {
  return <BaseToolbar.Group data-slot="toolbar-group" className={cn('flex items-center gap-0.5', className)} {...props} />
}

export function ToolbarSeparator({ className, ...props }: WithClass<BaseToolbar.Separator.Props>) {
  return (
    <BaseToolbar.Separator
      data-slot="toolbar-separator"
      className={cn(
        'shrink-0 bg-border data-[orientation=horizontal]:my-1 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-4 data-[orientation=vertical]:mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:w-px',
        className,
      )}
      {...props}
    />
  )
}

export function ToolbarLink({ className, ...props }: WithClass<BaseToolbar.Link.Props>) {
  return (
    <BaseToolbar.Link
      data-slot="toolbar-link"
      className={cn(
        'focus-ring inline-flex h-control-sm items-center rounded-md px-2 text-sm text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline',
        className,
      )}
      {...props}
    />
  )
}

export function ToolbarInput({ className, ...props }: WithClass<BaseToolbar.Input.Props>) {
  return (
    <BaseToolbar.Input
      data-slot="toolbar-input"
      className={cn('surface-input h-control-sm min-w-0 px-2 text-sm outline-none placeholder:text-muted-foreground', className)}
      {...props}
    />
  )
}
