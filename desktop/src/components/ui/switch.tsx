import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { cn } from '@/lib/utils'

const sizes = {
  sm: { root: 'h-4 w-7', thumb: 'size-3 data-checked:translate-x-3' },
  md: { root: 'h-5 w-9', thumb: 'size-4 data-checked:translate-x-4' },
} as const

export type SwitchProps = Omit<BaseSwitch.Root.Props, 'className'> & { className?: string; size?: keyof typeof sizes }

export function Switch({ className, size = 'md', ...props }: SwitchProps) {
  return (
    <BaseSwitch.Root
      data-slot="switch"
      className={cn(
        'interactive focus-ring anim-toggle inline-flex shrink-0 items-center rounded-pill bg-input p-0.5 data-checked:bg-primary',
        sizes[size].root,
        className,
      )}
      {...props}
    >
      <BaseSwitch.Thumb
        data-slot="switch-thumb"
        className={cn('anim-toggle pointer-events-none block rounded-pill bg-background shadow-ui-sm', sizes[size].thumb)}
      />
    </BaseSwitch.Root>
  )
}
