import { Input as BaseInput } from '@base-ui/react/input'
import { cn } from '@/lib/utils'

const inputClass =
  'surface-input h-control-md w-full min-w-0 px-3 text-sm outline-none placeholder:text-muted-foreground data-disabled:cursor-not-allowed'

export type InputProps = Omit<BaseInput.Props, 'className'> & { className?: string }

export function Input({ className, ...props }: InputProps) {
  return <BaseInput data-slot="input" className={cn(inputClass, className)} {...props} />
}
