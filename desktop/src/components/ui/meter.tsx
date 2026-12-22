import type { ReactNode } from 'react'
import { Meter as BaseMeter } from '@base-ui/react/meter'
import { cn } from '@/lib/utils'

export type MeterProps = Omit<BaseMeter.Root.Props, 'className'> & {
  className?: string
  label?: ReactNode
  showValue?: boolean
}

export function Meter({ label, showValue, className, children, ...props }: MeterProps) {
  return (
    <BaseMeter.Root data-slot="meter" className={cn('grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2', className)} {...props}>
      {label != null && <BaseMeter.Label data-slot="meter-label" className="text-sm font-medium">{label}</BaseMeter.Label>}
      {showValue && <BaseMeter.Value data-slot="meter-value" className="col-start-2 text-sm text-muted-foreground tabular-nums" />}
      <BaseMeter.Track data-slot="meter-track" className="col-span-2 h-2 overflow-hidden rounded-pill bg-muted">
        <BaseMeter.Indicator
          data-slot="meter-indicator"
          className="block h-full rounded-pill bg-brand transition-[width] duration-(--dur-toggle) ease-toggle"
        />
      </BaseMeter.Track>
      {children}
    </BaseMeter.Root>
  )
}
