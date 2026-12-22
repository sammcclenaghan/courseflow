import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export const Dialog = BaseDialog.Root

export type DialogTriggerProps = Omit<BaseDialog.Trigger.Props, 'className'> & { className?: string }

export function DialogTrigger({ className, ...props }: DialogTriggerProps) {
  return <BaseDialog.Trigger data-slot="dialog-trigger" className={cn('focus-ring', className)} {...props} />
}

export type DialogContentProps = Omit<BaseDialog.Popup.Props, 'className'> & {
  className?: string
  /** Render the corner close button. */
  showClose?: boolean
}

export function DialogContent({ className, children, showClose = true, ...props }: DialogContentProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop data-slot="dialog-backdrop" className="anim-fade fixed inset-0 z-50 bg-foreground/30" />
      <BaseDialog.Viewport data-slot="dialog-viewport" className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
        <BaseDialog.Popup
          data-slot="dialog-content"
          className={cn('surface-popover anim-dialog relative flex w-full max-w-md flex-col gap-5 p-6 outline-none', className)}
          {...props}
        >
          {children}
          {showClose && (
            <BaseDialog.Close
              data-slot="dialog-close-icon"
              aria-label="Close"
              className="interactive focus-ring absolute top-4 right-4 flex size-control-sm items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <Icon name="x" className="size-4" />
            </BaseDialog.Close>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  )
}

export function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="dialog-header" className={cn('flex flex-col gap-1.5 pr-8', className)} {...props} />
}

export function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  )
}

export type DialogTitleProps = Omit<BaseDialog.Title.Props, 'className'> & { className?: string }

export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return <BaseDialog.Title data-slot="dialog-title" className={cn('text-lg font-strong tracking-tight', className)} {...props} />
}

export type DialogDescriptionProps = Omit<BaseDialog.Description.Props, 'className'> & { className?: string }

export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <BaseDialog.Description
      data-slot="dialog-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export type DialogCloseProps = Omit<BaseDialog.Close.Props, 'className'> & { className?: string }

export function DialogClose({ className, ...props }: DialogCloseProps) {
  return <BaseDialog.Close data-slot="dialog-close" className={cn('focus-ring', className)} {...props} />
}
