// Icons for this theme: Phosphor, bold. Use <Icon name="..."> everywhere so the whole app switches together.
// Only the icons the app uses are here (each one is bundled): add a name to the map to use another.
import {
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  CaretUpDown,
  Check,
  Copy,
  Hourglass,
  ListChecks,
  MagnifyingGlass,
  SquaresFour,
  User,
  X,
} from "@phosphor-icons/react";
import type { ComponentType, SVGProps } from "preact/compat";
import { cn } from "../../cn.ts";

const icons = {
  check: Check,
  copy: Copy,
  "chevron-down": CaretDown,
  "chevron-up": CaretUp,
  "chevron-left": CaretLeft,
  "chevron-right": CaretRight,
  "chevrons-up-down": CaretUpDown,
  x: X,
  search: MagnifyingGlass,
  user: User,
  hourglass: Hourglass,
  grid: SquaresFour,
  list: ListChecks,
} as const;

export type IconName = keyof typeof icons;
export type IconProps = { name: IconName; className?: string } & Omit<
  SVGProps<SVGSVGElement>,
  "ref"
>;

export function Icon({ name, className, ...props }: IconProps) {
  const C = icons[name] as ComponentType<Record<string, unknown>>;
  return (
    <C
      aria-hidden
      className={cn("size-[1.15em] shrink-0", className)}
      weight="bold"
      {...props}
    />
  );
}
