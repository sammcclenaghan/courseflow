import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

const sizes = { sm: 'size-3.5', md: 'size-4', lg: 'size-6' } as const

export function Spinner({ size = 'md', className, ...props }: Omit<ComponentProps<typeof Icon>, 'name'> & { size?: keyof typeof sizes }) {
  return <Icon data-slot="spinner" name="loader" role="status" aria-label="Loading" className={cn('animate-spin', sizes[size], className)} {...props} />
}
