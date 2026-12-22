import { Toggle } from '@base-ui/react/toggle'
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group'
import { cn } from '@/lib/utils'

export function ToggleGroup({ className, ...props }: Omit<BaseToggleGroup.Props<string>, 'className'> & { className?: string }) {
  return (
    <BaseToggleGroup
      data-slot="toggle-group"
      className={cn(
        'inline-flex w-fit items-center gap-0.5 rounded-lg border-ui border-border bg-background p-0.5 data-[orientation=vertical]:flex-col',
        className,
      )}
      {...props}
    />
  )
}

export function ToggleGroupItem({ className, ...props }: Omit<Toggle.Props<string>, 'className'> & { className?: string }) {
  return (
    <Toggle
      data-slot="toggle-group-item"
      className={cn(
        'interactive focus-ring inline-flex h-control-sm min-w-control-sm shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium whitespace-nowrap text-muted-foreground select-none',
        'hover:bg-accent hover:text-accent-foreground',
        'data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary-hover data-pressed:hover:text-primary-foreground',
        className,
      )}
      {...props}
    />
  )
}
