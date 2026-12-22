import { Radio } from '@base-ui/react/radio'
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group'
import { cn } from '@/lib/utils'

export function RadioGroup({ className, ...props }: Omit<BaseRadioGroup.Props, 'className'> & { className?: string }) {
  return <BaseRadioGroup data-slot="radio-group" className={cn('flex flex-col gap-2.5', className)} {...props} />
}

export function RadioGroupItem({ className, ...props }: Omit<Radio.Root.Props, 'className'> & { className?: string }) {
  return (
    <Radio.Root
      data-slot="radio-group-item"
      className={cn(
        'interactive focus-ring inline-flex size-4 shrink-0 items-center justify-center rounded-full border-ui border-input bg-background',
        'data-checked:border-primary data-checked:bg-primary data-invalid:border-destructive',
        className,
      )}
      {...props}
    >
      <Radio.Indicator
        data-slot="radio-group-indicator"
        className="anim-toggle size-1.5 rounded-full bg-primary-foreground data-ending-style:scale-0 data-starting-style:scale-0"
      />
    </Radio.Root>
  )
}
