import { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card'
import { cn } from '@/lib/utils'

export const PreviewCard = BasePreviewCard.Root

export type PreviewCardTriggerProps = Omit<BasePreviewCard.Trigger.Props, 'className'> & { className?: string }

export function PreviewCardTrigger({ className, ...props }: PreviewCardTriggerProps) {
  return (
    <BasePreviewCard.Trigger
      data-slot="preview-card-trigger"
      className={cn('focus-ring rounded-sm font-medium text-brand underline-offset-4 hover:underline', className)}
      {...props}
    />
  )
}

type Placement = Pick<BasePreviewCard.Positioner.Props, 'side' | 'align' | 'sideOffset' | 'alignOffset'>

export type PreviewCardContentProps = Omit<BasePreviewCard.Popup.Props, 'className'> & Placement & { className?: string }

export function PreviewCardContent({ className, side, align = 'center', sideOffset = 8, alignOffset, ...props }: PreviewCardContentProps) {
  return (
    <BasePreviewCard.Portal>
      <BasePreviewCard.Positioner
        data-slot="preview-card-positioner"
        className="z-50 outline-none"
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
      >
        <BasePreviewCard.Popup
          data-slot="preview-card-content"
          className={cn('surface-popover anim-pop w-72 max-w-(--available-width) p-4 text-sm outline-none', className)}
          {...props}
        />
      </BasePreviewCard.Positioner>
    </BasePreviewCard.Portal>
  )
}
