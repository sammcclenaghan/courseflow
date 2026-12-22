import { Toast as BaseToast } from '@base-ui/react/toast'
import { cn } from '@/lib/utils'
import { Icon } from './icon'
import { buttonClass } from './button'

export const ToastProvider = BaseToast.Provider
export const useToast = BaseToast.useToastManager

const typeIcons = {
  success: <Icon name="success" className="size-4 text-success" />,
  error: <Icon name="error" className="size-4 text-destructive" />,
  warning: <Icon name="warning" className="size-4 text-warning" />,
  info: <Icon name="info" className="size-4 text-info" />,
}

// Stacked toasts: collapsed they peek behind the front toast, expanded (hover/focus) they fan out.
// The CSS variables come from Base UI (--toast-index, --toast-offset-y, --toast-height, swipe movement).
const toastClass = [
  '[--gap:0.75rem] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]',
  '[--height:var(--toast-frontmost-height,var(--toast-height))]',
  '[--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))]',
  'surface-popover focus-ring absolute right-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom select-none',
  'h-(--height) data-expanded:h-(--toast-height)',
  'transition-[transform,opacity,height] duration-(--dur-overlay) ease-overlay',
  "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
  '[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))]',
  'data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]',
  'data-starting-style:[transform:translateY(150%)]',
  'data-ending-style:opacity-0 data-limited:opacity-0',
  '[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]',
  'data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]',
  'data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]',
  'data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]',
  'data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]',
].join(' ')

export type ToasterProps = Omit<BaseToast.Viewport.Props, 'className' | 'children'> & { className?: string }

/** Renders the toast stack. Place once inside ToastProvider. */
export function Toaster({ className, ...props }: ToasterProps) {
  return (
    <BaseToast.Portal>
      <BaseToast.Viewport
        data-slot="toaster"
        className={cn('fixed right-4 bottom-4 z-50 w-[calc(100vw-2rem)] outline-none sm:w-[22.5rem]', className)}
        {...props}
      >
        <ToastList />
      </BaseToast.Viewport>
    </BaseToast.Portal>
  )
}

function ToastList() {
  const { toasts } = BaseToast.useToastManager()
  return toasts.map(toast => (
    <BaseToast.Root key={toast.id} toast={toast} data-slot="toast" className={toastClass}>
      <BaseToast.Content
        data-slot="toast-content"
        className="flex gap-3 overflow-hidden p-4 transition-opacity duration-(--dur-overlay) data-behind:opacity-0 data-expanded:opacity-100"
      >
        {toast.type && toast.type in typeIcons && (
          <span data-slot="toast-icon" className="flex h-lh shrink-0 items-center text-sm">
            {typeIcons[toast.type as keyof typeof typeIcons]}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 pr-6">
          <BaseToast.Title data-slot="toast-title" className="text-sm font-medium" />
          <BaseToast.Description data-slot="toast-description" className="text-sm text-muted-foreground" />
          <BaseToast.Action data-slot="toast-action" className={buttonClass({ variant: 'outline', size: 'sm', className: 'mt-2 self-start' })} />
        </div>
        <BaseToast.Close
          data-slot="toast-close"
          aria-label="Dismiss"
          className="interactive focus-ring absolute top-3 right-3 flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <Icon name="x" className="size-3.5" />
        </BaseToast.Close>
      </BaseToast.Content>
    </BaseToast.Root>
  ))
}
