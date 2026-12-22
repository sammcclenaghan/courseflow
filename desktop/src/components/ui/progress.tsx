import type { ReactNode } from 'react'
import { Progress as BaseProgress } from '@base-ui/react/progress'
import { cn } from '@/lib/utils'

export type ProgressProps = Omit<BaseProgress.Root.Props, 'className'> & {
  className?: string
  label?: ReactNode
  showValue?: boolean
}

// value={null} renders the indeterminate state.
export function Progress({ label, showValue, className, children, ...props }: ProgressProps) {
  return (
    <BaseProgress.Root data-slot="progress" className={cn('grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2', className)} {...props}>
      {label != null && <BaseProgress.Label data-slot="progress-label" className="text-sm font-medium">{label}</BaseProgress.Label>}
      {showValue && <BaseProgress.Value data-slot="progress-value" className="col-start-2 text-sm text-muted-foreground tabular-nums" />}
      <BaseProgress.Track data-slot="progress-track" className="col-span-2 h-2 overflow-hidden rounded-pill bg-muted">
        <BaseProgress.Indicator
          data-slot="progress-indicator"
          className="block h-full rounded-pill bg-brand transition-[width,background-color] duration-(--dur-toggle) ease-toggle data-complete:bg-success data-indeterminate:w-full data-indeterminate:animate-pulse"
        />
      </BaseProgress.Track>
      {children}
    </BaseProgress.Root>
  )
}
