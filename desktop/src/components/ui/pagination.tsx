import type { ComponentProps } from 'react'
import { buttonClass } from './button'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export function Pagination({ className, ...props }: ComponentProps<'nav'>) {
  return <nav data-slot="pagination" aria-label="Pagination" className={cn('mx-auto flex w-full justify-center', className)} {...props} />
}

export function PaginationContent({ className, ...props }: ComponentProps<'ul'>) {
  return <ul data-slot="pagination-content" className={cn('flex items-center gap-1', className)} {...props} />
}

export function PaginationItem(props: ComponentProps<'li'>) {
  return <li data-slot="pagination-item" {...props} />
}

type ButtonSize = NonNullable<Parameters<typeof buttonClass>[0]>['size']

export type PaginationLinkProps = ComponentProps<'a'> & { isActive?: boolean; size?: ButtonSize }

export function PaginationLink({ isActive, size = 'icon', className, ...props }: PaginationLinkProps) {
  return (
    <a
      data-slot="pagination-link"
      data-active={isActive || undefined}
      aria-current={isActive ? 'page' : undefined}
      className={buttonClass({ variant: isActive ? 'outline' : 'ghost', size, className: cn('text-sm tabular-nums', className) })}
      {...props}
    />
  )
}

export function PaginationPrevious({ className, ...props }: PaginationLinkProps) {
  return (
    <PaginationLink data-slot="pagination-previous" aria-label="Go to previous page" size="md" className={cn('gap-1 px-2.5', className)} {...props}>
      <Icon name="chevron-left" className="size-4" />
      <span className="hidden sm:inline">Previous</span>
    </PaginationLink>
  )
}

export function PaginationNext({ className, ...props }: PaginationLinkProps) {
  return (
    <PaginationLink data-slot="pagination-next" aria-label="Go to next page" size="md" className={cn('gap-1 px-2.5', className)} {...props}>
      <span className="hidden sm:inline">Next</span>
      <Icon name="chevron-right" className="size-4" />
    </PaginationLink>
  )
}

export function PaginationEllipsis({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span data-slot="pagination-ellipsis" aria-hidden className={cn('flex size-control-md items-center justify-center text-muted-foreground', className)} {...props}>
      <Icon name="more" className="size-4" />
      <span className="sr-only">More pages</span>
    </span>
  )
}
