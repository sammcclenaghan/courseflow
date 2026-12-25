// The status pills: where a course or a section stands, in a word. Each is a soft pill with a filled round mark,
// so none says it by colour alone: a check for what's fine, an exclamation mark for a conflict.
import type { ComponentChildren } from "preact";
import { cn } from "../cn.ts";
import { Badge } from "./ui/badge.tsx";
import { Icon } from "./ui/icon.tsx";

const marks = {
  success: { icon: "check", fill: "bg-success text-background" },
  warning: { icon: "exclamation", fill: "bg-warning text-warning-foreground" },
} as const;

/** The round mark by itself, for where there's no room for a word (give what wears it the word). */
export const Mark = ({
  variant,
  className,
}: {
  variant: keyof typeof marks;
  className?: string;
}) => (
  <span
    aria-hidden="true"
    className={cn(
      "flex size-4 shrink-0 items-center justify-center rounded-pill",
      marks[variant].fill,
      className,
    )}
  >
    <Icon name={marks[variant].icon} className="size-2.5!" />
  </span>
);

/** A pill that pops in when its status begins. */
export const Status = ({
  variant,
  className,
  children,
}: {
  variant: keyof typeof marks;
  className?: string;
  children: ComponentChildren;
}) => (
  <Badge
    variant={variant}
    className={cn(
      "anim-pop-in gap-1.5 py-0.5 pr-2.5 pl-1 text-base font-medium",
      className,
    )}
  >
    <Mark variant={variant} />
    {children}
  </Badge>
);

/** Lochie's status pill: a course that's on the schedule. */
export const OnSchedule = () => <Status variant="success">On schedule</Status>;

/** A section that meets at the same time as another, or a course with one: never red, it's a thing to fix, not an error. */
export const Conflict = () => <Status variant="warning">Conflict</Status>;
