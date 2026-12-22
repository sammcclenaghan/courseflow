import { Field as BaseField } from '@base-ui/react/field'
import { cn } from '@/lib/utils'

type WithClass<P> = Omit<P, 'className'> & { className?: string }

export function Field({ className, ...props }: WithClass<BaseField.Root.Props>) {
  return <BaseField.Root data-slot="field" className={cn('flex flex-col gap-1.5', className)} {...props} />
}

export function FieldLabel({ className, ...props }: WithClass<BaseField.Label.Props>) {
  return (
    <BaseField.Label
      data-slot="field-label"
      className={cn(
        'flex items-center gap-2 text-sm font-medium text-foreground select-none data-disabled:opacity-(--disabled-opacity)',
        className,
      )}
      {...props}
    />
  )
}

export function FieldDescription({ className, ...props }: WithClass<BaseField.Description.Props>) {
  return <BaseField.Description data-slot="field-description" className={cn('text-xs text-muted-foreground', className)} {...props} />
}

export function FieldError({ className, ...props }: WithClass<BaseField.Error.Props>) {
  return <BaseField.Error data-slot="field-error" className={cn('anim-fade text-xs text-destructive', className)} {...props} />
}
