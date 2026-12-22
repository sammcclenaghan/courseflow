import { useId, type ReactNode } from 'react'
import { NumberField as BaseNumberField } from '@base-ui/react/number-field'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export type NumberFieldProps = Omit<BaseNumberField.Root.Props, 'className'> & {
  className?: string
  /** Optional label; drag it horizontally to scrub the value. */
  label?: ReactNode
  placeholder?: string
}

const stepper =
  'flex h-full w-control-sm shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors duration-150 select-none hover:bg-accent hover:text-accent-foreground data-disabled:cursor-not-allowed data-disabled:opacity-(--disabled-opacity) data-disabled:hover:bg-transparent'

export function NumberField({ className, label, placeholder, id, ...props }: NumberFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <BaseNumberField.Root data-slot="number-field" id={inputId} className={cn('flex flex-col gap-1.5', className)} {...props}>
      {label != null && (
        <BaseNumberField.ScrubArea data-slot="number-field-scrub-area" className="w-fit cursor-ew-resize select-none">
          <label htmlFor={inputId} className="cursor-ew-resize text-sm font-medium text-foreground">
            {label}
          </label>
          <BaseNumberField.ScrubAreaCursor data-slot="number-field-scrub-cursor" className="text-foreground">
            <Icon name="chevrons-up-down" className="size-4 rotate-90" />
          </BaseNumberField.ScrubAreaCursor>
        </BaseNumberField.ScrubArea>
      )}
      <BaseNumberField.Group data-slot="number-field-group" className="surface-input flex h-control-md w-full items-center overflow-hidden">
        <BaseNumberField.Decrement data-slot="number-field-decrement" className={stepper}>
          <Icon name="minus" className="size-3.5" />
        </BaseNumberField.Decrement>
        <BaseNumberField.Input
          data-slot="number-field-input"
          placeholder={placeholder}
          className="h-full w-full min-w-0 flex-1 bg-transparent px-1 text-center text-sm tabular-nums outline-none placeholder:text-muted-foreground"
        />
        <BaseNumberField.Increment data-slot="number-field-increment" className={stepper}>
          <Icon name="plus" className="size-3.5" />
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  )
}
