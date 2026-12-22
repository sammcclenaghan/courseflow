import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible'
import { cn } from '@/lib/utils'

export function Collapsible({ className, ...props }: Omit<BaseCollapsible.Root.Props, 'className'> & { className?: string }) {
  return <BaseCollapsible.Root data-slot="collapsible" className={cn('flex flex-col', className)} {...props} />
}

// Unstyled beyond press/focus states: pass buttonClass(...) or your own classes for the look.
export function CollapsibleTrigger({ className, ...props }: Omit<BaseCollapsible.Trigger.Props, 'className'> & { className?: string }) {
  return <BaseCollapsible.Trigger data-slot="collapsible-trigger" className={cn('group interactive focus-ring', className)} {...props} />
}

export function CollapsibleContent({ className, ...props }: Omit<BaseCollapsible.Panel.Props, 'className'> & { className?: string }) {
  return (
    <BaseCollapsible.Panel
      data-slot="collapsible-content"
      className={cn(
        'h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-(--dur-overlay) ease-overlay data-starting-style:h-0 data-ending-style:h-0 [&[hidden]:not([hidden=until-found])]:hidden',
        className,
      )}
      {...props}
    />
  )
}
