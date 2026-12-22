import { Fieldset as BaseFieldset } from '@base-ui/react/fieldset'
import { cn } from '@/lib/utils'

export function Fieldset({ className, ...props }: Omit<BaseFieldset.Root.Props, 'className'> & { className?: string }) {
  return (
    <BaseFieldset.Root
      data-slot="fieldset"
      className={cn('flex min-w-0 flex-col gap-4 data-disabled:opacity-(--disabled-opacity)', className)}
      {...props}
    />
  )
}

export function FieldsetLegend({ className, ...props }: Omit<BaseFieldset.Legend.Props, 'className'> & { className?: string }) {
  return <BaseFieldset.Legend data-slot="fieldset-legend" className={cn('text-base font-medium text-foreground', className)} {...props} />
}
