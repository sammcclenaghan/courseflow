import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog'
import { cn } from '@/lib/utils'

export const AlertDialog = BaseAlertDialog.Root

export type AlertDialogTriggerProps = Omit<BaseAlertDialog.Trigger.Props, 'className'> & { className?: string }

export function AlertDialogTrigger({ className, ...props }: AlertDialogTriggerProps) {
  return <BaseAlertDialog.Trigger data-slot="alert-dialog-trigger" className={cn('focus-ring', className)} {...props} />
}

export type AlertDialogContentProps = Omit<BaseAlertDialog.Popup.Props, 'className'> & { className?: string }

export function AlertDialogContent({ className, ...props }: AlertDialogContentProps) {
  return (
    <BaseAlertDialog.Portal>
      <BaseAlertDialog.Backdrop data-slot="alert-dialog-backdrop" className="anim-fade fixed inset-0 z-50 bg-foreground/30" />
      <BaseAlertDialog.Viewport
        data-slot="alert-dialog-viewport"
        className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4"
      >
        <BaseAlertDialog.Popup
          data-slot="alert-dialog-content"
          className={cn('surface-popover anim-dialog flex w-full max-w-sm flex-col gap-5 p-6 outline-none', className)}
          {...props}
        />
      </BaseAlertDialog.Viewport>
    </BaseAlertDialog.Portal>
  )
}

export function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-dialog-header" className={cn('flex flex-col gap-1.5', className)} {...props} />
}

export function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  )
}

export type AlertDialogTitleProps = Omit<BaseAlertDialog.Title.Props, 'className'> & { className?: string }

export function AlertDialogTitle({ className, ...props }: AlertDialogTitleProps) {
  return (
    <BaseAlertDialog.Title
      data-slot="alert-dialog-title"
      className={cn('text-lg font-strong tracking-tight', className)}
      {...props}
    />
  )
}

export type AlertDialogDescriptionProps = Omit<BaseAlertDialog.Description.Props, 'className'> & { className?: string }

export function AlertDialogDescription({ className, ...props }: AlertDialogDescriptionProps) {
  return (
    <BaseAlertDialog.Description
      data-slot="alert-dialog-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export type AlertDialogCloseProps = Omit<BaseAlertDialog.Close.Props, 'className'> & { className?: string }

export function AlertDialogClose({ className, ...props }: AlertDialogCloseProps) {
  return <BaseAlertDialog.Close data-slot="alert-dialog-close" className={cn('focus-ring', className)} {...props} />
}
