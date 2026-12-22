import { createContext, useContext } from 'react'
import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import { cn } from '@/lib/utils'

export type TabsVariant = 'segmented' | 'underline'
const VariantContext = createContext<TabsVariant>('segmented')

export function Tabs({ className, ...props }: Omit<BaseTabs.Root.Props, 'className'> & { className?: string }) {
  return <BaseTabs.Root data-slot="tabs" className={cn('flex flex-col gap-3', className)} {...props} />
}

const lists = {
  segmented: 'inline-flex h-control-md w-fit items-center gap-0.5 rounded-lg bg-muted p-0.5',
  underline: 'flex items-center gap-5 border-b-(length:--border-width) border-border',
}

const indicators = {
  segmented:
    'top-0 left-0 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) translate-y-(--active-tab-top) rounded-md bg-background shadow-ui-sm',
  underline:
    'bottom-[calc(var(--border-width)*-1)] left-0 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-pill bg-foreground',
}

export function TabsList({ variant = 'segmented', className, children, ...props }: Omit<BaseTabs.List.Props, 'className'> & { variant?: TabsVariant; className?: string }) {
  return (
    <VariantContext.Provider value={variant}>
      <BaseTabs.List data-slot="tabs-list" data-variant={variant} className={cn('relative z-0 text-muted-foreground', lists[variant], className)} {...props}>
        {children}
        <BaseTabs.Indicator
          data-slot="tabs-indicator"
          className={cn('absolute -z-1 transition-[translate,width,height] duration-(--dur-toggle) ease-toggle', indicators[variant])}
        />
      </BaseTabs.List>
    </VariantContext.Provider>
  )
}

const tabs = {
  segmented: 'h-full flex-1 rounded-md px-3',
  underline: 'h-control-md rounded-sm px-0.5',
}

export function TabsTab({ className, ...props }: Omit<BaseTabs.Tab.Props, 'className'> & { className?: string }) {
  const variant = useContext(VariantContext)
  return (
    <BaseTabs.Tab
      data-slot="tabs-tab"
      className={cn(
        'interactive focus-ring inline-flex items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap select-none hover:text-foreground data-active:text-foreground [&_svg]:size-4',
        tabs[variant],
        className,
      )}
      {...props}
    />
  )
}

export function TabsPanel({ className, ...props }: Omit<BaseTabs.Panel.Props, 'className'> & { className?: string }) {
  return <BaseTabs.Panel data-slot="tabs-panel" className={cn('focus-ring rounded-md text-sm', className)} {...props} />
}
