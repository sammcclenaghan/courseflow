import { Slider as BaseSlider } from '@base-ui/react/slider'
import type React from 'react'
import { cn } from '@/lib/utils'

export type SliderProps = Omit<BaseSlider.Root.Props, 'className'> & {
  className?: string
  /** Accessible name per thumb, e.g. i => ['Minimum price', 'Maximum price'][i]. */
  getAriaLabel?: (index: number) => string
}

// One thumb per value: pass an array to value/defaultValue for a range.
export function Slider({ className, getAriaLabel, ...props }: SliderProps) {
  const v = props.value ?? props.defaultValue
  const count = Array.isArray(v) ? v.length : 1
  return (
    <BaseSlider.Root data-slot="slider" className={cn('w-full data-disabled:opacity-(--disabled-opacity)', className)} {...props}>
      <BaseSlider.Control
        data-slot="slider-control"
        className="flex w-full touch-none items-center py-2 select-none data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col data-[orientation=vertical]:px-2"
      >
        <BaseSlider.Track
          data-slot="slider-track"
          className="relative h-1.5 w-full grow rounded-pill bg-foreground/12 select-none data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5"
        >
          <BaseSlider.Indicator data-slot="slider-indicator" className="rounded-pill bg-primary select-none" />
          {Array.from({ length: count }, (_, i) => (
            <BaseSlider.Thumb
              key={i}
              index={i}
              getAriaLabel={getAriaLabel}
              data-slot="slider-thumb"
              className={cn(
                'size-4 cursor-grab rounded-pill border-ui border-primary bg-background shadow-ui-sm select-none',
                'transition-[scale,box-shadow] duration-(--dur-toggle) ease-toggle hover:scale-110 data-dragging:scale-110 data-dragging:cursor-grabbing',
                'has-focus-visible:outline-(length:--ring-width) has-focus-visible:outline-offset-(--ring-offset) has-focus-visible:outline-ring/60 has-focus-visible:outline-solid',
                'data-disabled:cursor-not-allowed data-disabled:hover:scale-100',
              )}
            />
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  )
}

/** The slider's name, above it. */
export function SliderLabel({ className, ...props }: React.ComponentProps<'span'>) {
  return <span data-slot="slider-label" className={cn('text-sm font-medium', className)} {...props} />
}

/** The slider's current value, beside its label. */
export function SliderValue({ className, ...props }: React.ComponentProps<'span'>) {
  return <span data-slot="slider-value" className={cn('text-sm text-muted-foreground tabular-nums', className)} {...props} />
}
