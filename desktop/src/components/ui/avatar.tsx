import type { ComponentProps } from 'react'
import { Avatar as BaseAvatar } from '@base-ui/react/avatar'
import { cn } from '@/lib/utils'

const sizes = {
  sm: 'size-6 text-xs',
  md: 'size-8 text-xs',
  lg: 'size-11 text-base',
} as const

export type AvatarSize = keyof typeof sizes

export function Avatar({ size = 'md', className, ...props }: Omit<BaseAvatar.Root.Props, 'className'> & { size?: AvatarSize; className?: string }) {
  return (
    <BaseAvatar.Root
      data-slot="avatar"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-pill bg-muted align-middle font-medium text-muted-foreground select-none',
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}

export function AvatarImage({ className, ...props }: Omit<BaseAvatar.Image.Props, 'className'> & { className?: string }) {
  return <BaseAvatar.Image data-slot="avatar-image" className={cn('size-full object-cover', className)} {...props} />
}

export function AvatarFallback({ className, ...props }: Omit<BaseAvatar.Fallback.Props, 'className'> & { className?: string }) {
  return <BaseAvatar.Fallback data-slot="avatar-fallback" className={cn('flex size-full items-center justify-center', className)} {...props} />
}

export function AvatarGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="avatar-group"
      className={cn('flex items-center -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background', className)}
      {...props}
    />
  )
}
