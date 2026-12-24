// The week before its first course: it says so, and offers the way in. Drawn over the calendar by app.tsx.
import { cn } from "../cn.ts";
import { termName } from "../format.ts";
import { Button } from "./ui/button.tsx";

/** Three classes that aren't there yet, drawn as previews are: grey, edged in dashes. */
const GHOSTS = ["mt-0 h-7", "mt-4 h-10", "mt-1.5 h-6"];

export function EmptyWeek({
  term,
  phone,
  away,
  find,
}: {
  term: string;
  phone: boolean;
  /** Phone: the search page is up, and this goes the way the calendar under it does. */
  away?: boolean;
  /** Puts the cursor in the search field. */
  find: () => void;
}) {
  return (
    <div
      inert={away}
      className={cn(
        "pointer-events-none absolute inset-0 z-1 flex items-center justify-center ease-sheet transition-[opacity,translate]",
        away && "translate-y-4 opacity-0",
        phone ? "pl-[3rem]" : "pl-[3.25rem]", // centred on the days, not the hours beside them
      )}
    >
      {/* A soft cloud of the page's colour clears the grid's lines from behind the words. */}
      <div className="anim-swap pointer-events-auto flex max-w-[15rem] flex-col items-center rounded-tray bg-background p-3 text-center shadow-[0_0_1.5rem_0.75rem_var(--color-background)]">
        <div aria-hidden className="mb-5 flex gap-1.5">
          {GHOSTS.map((g) => (
            <span
              key={g}
              className={cn("w-8 rounded-[6px] bg-preview bg-dashed", g)}
            />
          ))}
        </div>
        <p className="font-strong">Nothing in {termName(term)} yet</p>
        <p className="text-balance text-muted-foreground">
          Find a course and choose its sections. They land here.
        </p>
        <Button
          size="lg"
          onClick={find}
          className={cn("mt-5 rounded-pill px-6", phone && "h-[3rem]")}
        >
          Find a course
        </Button>
      </div>
    </div>
  );
}
