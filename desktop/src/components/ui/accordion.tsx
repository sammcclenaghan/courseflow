import { Accordion as BaseAccordion } from '@base-ui/react/accordion'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export function Accordion({ className, ...props }: Omit<BaseAccordion.Root.Props, 'className'> & { className?: string }) {
  return <BaseAccordion.Root data-slot="accordion" className={cn('flex w-full flex-col', className)} {...props} />
}

export function AccordionItem({ className, ...props }: Omit<BaseAccordion.Item.Props, 'className'> & { className?: string }) {
  return (
    <BaseAccordion.Item
      data-slot="accordion-item"
      className={cn('border-b-(length:--border-width) border-border last:border-b-0', className)}
      {...props}
    />
  )
}

export function AccordionTrigger({ className, children, ...props }: Omit<BaseAccordion.Trigger.Props, 'className'> & { className?: string }) {
  return (
    <BaseAccordion.Header data-slot="accordion-header" className="flex">
      <BaseAccordion.Trigger
        data-slot="accordion-trigger"
        className={cn(
          'group interactive focus-ring flex flex-1 items-center justify-between gap-4 rounded-md py-3.5 text-left text-sm font-medium text-foreground select-none hover:underline underline-offset-4',
          className,
        )}
        {...props}
      >
        {children}
        <Icon
          name="chevron-down"
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--dur-toggle) ease-toggle group-data-panel-open:rotate-180"
        />
      </BaseAccordion.Trigger>
    </BaseAccordion.Header>
  )
}

export function AccordionContent({ className, children, ...props }: Omit<BaseAccordion.Panel.Props, 'className'> & { className?: string }) {
  return (
    <BaseAccordion.Panel
      data-slot="accordion-content"
      className="h-(--accordion-panel-height) overflow-hidden text-sm text-muted-foreground transition-[height] duration-(--dur-overlay) ease-overlay data-starting-style:h-0 data-ending-style:h-0"
      {...props}
    >
      <div className={cn('pb-4', className)}>{children}</div>
    </BaseAccordion.Panel>
  )
}
