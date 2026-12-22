import { Separator as BaseSeparator } from '@base-ui/react/separator'
import { cn } from '@/lib/utils'

export function Separator({ className, ...props }: Omit<BaseSeparator.Props, 'className'> & { className?: string }) {
  return (
    <BaseSeparator
      data-slot="separator"
      className={cn(
        'shrink-0 bg-border data-[orientation=horizontal]:h-[max(1px,var(--border-width))] data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-[max(1px,var(--border-width))] data-[orientation=vertical]:self-stretch',
        className,
      )}
      {...props}
    />
  )
}
