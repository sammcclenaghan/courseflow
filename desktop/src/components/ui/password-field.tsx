import { PasswordFieldPreview as BasePasswordField } from '@base-ui/react/password-field'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export type PasswordFieldProps = Omit<BasePasswordField.Input.Props, 'className'> &
  Pick<BasePasswordField.Root.Props, 'revealed' | 'defaultRevealed' | 'onRevealedChange' | 'disabled' | 'id'> & {
    className?: string
    /** Classes for the input itself (className styles the surrounding box). */
    inputClassName?: string
  }

const indicatorClass =
  'anim-toggle flex items-center justify-center data-starting-style:scale-50 data-starting-style:opacity-0 data-ending-style:scale-50 data-ending-style:opacity-0'

// Password input with a show/hide toggle. Submitting the form hides the password again.
export function PasswordField({
  className,
  inputClassName,
  revealed,
  defaultRevealed,
  onRevealedChange,
  disabled,
  id,
  ...props
}: PasswordFieldProps) {
  return (
    <BasePasswordField.Root
      id={id}
      revealed={revealed}
      defaultRevealed={defaultRevealed}
      onRevealedChange={onRevealedChange}
      disabled={disabled}
    >
      <BasePasswordField.Group
        data-slot="password-field"
        className={cn('surface-input flex h-control-md w-full items-center gap-0.5 pr-1.5', className)}
      >
        <BasePasswordField.Input
          data-slot="password-field-input"
          className={cn(
            'h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground data-disabled:cursor-not-allowed',
            inputClassName,
          )}
          {...props}
        />
        <BasePasswordField.Toggle
          data-slot="password-field-toggle"
          aria-label="Show password"
          className="interactive focus-ring grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground *:[grid-area:1/1] hover:bg-accent hover:text-accent-foreground data-disabled:cursor-not-allowed"
        >
          <BasePasswordField.ToggleIndicator data-slot="password-field-toggle-indicator" match="off" className={indicatorClass}>
            <Icon name="eye-off" className="size-4" />
          </BasePasswordField.ToggleIndicator>
          <BasePasswordField.ToggleIndicator data-slot="password-field-toggle-indicator" match="on" className={indicatorClass}>
            <Icon name="eye" className="size-4" />
          </BasePasswordField.ToggleIndicator>
        </BasePasswordField.Toggle>
      </BasePasswordField.Group>
    </BasePasswordField.Root>
  )
}
