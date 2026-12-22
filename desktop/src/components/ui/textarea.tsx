import { Field } from '@base-ui/react/field'
import { cn } from '@/lib/utils'

// Field.Control rendered as a <textarea>, so it labels and validates like Input inside a Field.
export type TextareaProps = Omit<Field.Control.Props, 'className' | 'render'> & { className?: string; rows?: number }

export function Textarea({ className, rows = 3, ...props }: TextareaProps) {
  return (
    <Field.Control
      data-slot="textarea"
      render={<textarea rows={rows} />}
      className={cn(
        'surface-input field-sizing-content min-h-20 w-full min-w-0 resize-y px-3 py-2 text-sm outline-none placeholder:text-muted-foreground data-disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  )
}
