import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

type IconName = ComponentProps<typeof Icon>['name']

const variants = {
  info: { box: 'border-info/25 bg-info/8', icon: 'text-info', name: 'info' },
  success: { box: 'border-success/25 bg-success/8', icon: 'text-success', name: 'success' },
  warning: { box: 'border-warning/30 bg-warning/10', icon: 'text-warning', name: 'warning' },
  destructive: { box: 'border-destructive/25 bg-destructive/8', icon: 'text-destructive', name: 'error' },
  neutral: { box: 'border-border bg-card text-card-foreground', icon: 'text-muted-foreground', name: 'info' },
} as const satisfies Record<string, { box: string; icon: string; name: IconName }>

export type AlertVariant = keyof typeof variants

// `icon` overrides the variant's default icon; pass false to hide it.
export function Alert({ variant = 'neutral', icon, className, children, ...props }: ComponentProps<'div'> & { variant?: AlertVariant; icon?: IconName | false }) {
  const v = variants[variant]
  return (
    <div
      data-slot="alert"
      data-variant={variant}
      role="alert"
      className={cn('flex w-full items-start gap-3 rounded-xl border-ui px-4 py-3 text-sm text-foreground', v.box, className)}
      {...props}
    >
      {icon !== false && <Icon data-slot="alert-icon" name={icon ?? v.name} className={cn('mt-0.5 size-4 shrink-0', v.icon)} />}
      <div className="grid min-w-0 flex-1 gap-1">{children}</div>
    </div>
  )
}

export function AlertTitle({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="alert-title" className={cn('font-strong tracking-tight', className)} {...props} />
}

export function AlertDescription({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="alert-description" className={cn('text-sm text-muted-foreground [&_p]:leading-relaxed', className)} {...props} />
}
