import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { cn } from '@/lib/utils'

const variants = {
  default: 'bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground',
  outline: 'border-ui border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground',
} as const

const sizes = {
  sm: 'h-control-sm min-w-control-sm gap-1.5 px-2 text-sm',
  md: 'h-control-md min-w-control-md gap-2 px-2.5 text-sm',
} as const

export type ToggleProps = Omit<BaseToggle.Props<string>, 'className'> & {
  className?: string
  variant?: keyof typeof variants
  size?: keyof typeof sizes
}

export function Toggle({ className, variant = 'default', size = 'md', ...props }: ToggleProps) {
  return (
    <BaseToggle
      data-slot="toggle"
      className={cn(
        'interactive focus-ring inline-flex shrink-0 items-center justify-center rounded-lg font-medium whitespace-nowrap select-none',
        variants[variant],
        sizes[size],
        'data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary-hover data-pressed:hover:text-primary-foreground',
        className,
      )}
      {...props}
    />
  )
}
