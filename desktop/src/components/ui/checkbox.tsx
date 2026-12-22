import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export type CheckboxProps = Omit<BaseCheckbox.Root.Props, 'className'> & { className?: string }

export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <BaseCheckbox.Root
      data-slot="checkbox"
      className={cn(
        'interactive focus-ring inline-flex size-4 shrink-0 items-center justify-center rounded-sm border-ui border-input bg-background text-primary-foreground',
        'data-checked:border-primary data-checked:bg-primary data-indeterminate:border-primary data-indeterminate:bg-primary',
        'data-invalid:border-destructive',
        className,
      )}
      {...props}
    >
      <BaseCheckbox.Indicator
        data-slot="checkbox-indicator"
        className="anim-toggle flex items-center justify-center data-ending-style:scale-50 data-ending-style:opacity-0 data-starting-style:scale-50 data-starting-style:opacity-0"
        render={(p, state) => (
          <span {...p}>
            <Icon name={state.indeterminate ? 'minus' : 'check'} className="size-3.5" strokeWidth={3} />
          </span>
        )}
      />
    </BaseCheckbox.Root>
  )
}
