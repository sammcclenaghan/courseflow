import { CheckboxGroup as BaseCheckboxGroup } from '@base-ui/react/checkbox-group'
import { cn } from '@/lib/utils'

export function CheckboxGroup({ className, ...props }: Omit<BaseCheckboxGroup.Props, 'className'> & { className?: string }) {
  return <BaseCheckboxGroup data-slot="checkbox-group" className={cn('flex flex-col gap-2.5', className)} {...props} />
}
