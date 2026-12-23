import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { COURSES, type Section } from './catalog.ts'
import { DAYS, meetings, range } from './time.ts'
import { clusters, options, overlaps, seats, steps, when } from './schedule.ts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

// The week each term's calendar shows: its Monday's date.
// Each term's teaching weeks: the Monday of its first week, and how many weeks it runs.
// ponytail: approximate UVic dates, swap in the real academic calendar (reading breaks, exams) when there is one.
const TERMS: Record<string, [firstMonday: string, weeks: number]> = {
  'Summer 2026': ['2026-05-04', 13], 'Fall 2026': ['2026-09-07', 13], 'Spring 2027': ['2027-01-04', 14],
}
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const mondayOf = (term: string, week: number) => addDays(new Date(`${TERMS[term][0]}T00:00`), week * 7)
const month = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' })
/** "Sep 14 – 18", or "Sep 28 – Oct 2" across a month. */
const weekLabel = (mon: Date) => { const fri = addDays(mon, 4); return `${month(mon)} ${mon.getDate()} – ${fri.getMonth() === mon.getMonth() ? '' : `${month(fri)} `}${fri.getDate()}` }
/** The week of the term holding today, or the nearest one when today is outside the term. */
const thisWeek = (term: string) => Math.min(TERMS[term][1] - 1, Math.max(0, Math.floor((Date.now() - mondayOf(term, 0).getTime()) / (7 * 864e5))))
/** The first colour no course on this list has, so a term never repeats one while another is free. */
const freeTone = (list: Added[]) => { const used = list.map(a => a.tone % TONES.length); return [...TONES.keys()].find(i => !used.includes(i)) ?? list.length % TONES.length }
/** Course colours, from base's week: blue, green, orange, purple, pink, yellow, teal, then a grey (`event` in index.css mixes them). */
const TONES = [
  'event [--h:245]',
  'event [--h:155]',
  'event [--h:55]',
  'event [--h:300]',
  'event [--h:355]',
  'event [--h:98] [--c:1.35] [--dl:0.06]', // yellow sits lighter, or it turns mustard
  'event [--h:195]',
  'event [--h:262] [--c:0.25]',
]
/** A section being previewed: grey with soft dashes, so it reads as "not yet yours" whatever the course's colour. */
const PREVIEW = 'bg-[#f0f0f0] bg-dashed text-foreground/65'
const DAY = [8 * 60, 20 * 60] // the calendar runs 8 AM – 8 PM

/** Below 640px wide the app is the phone layout: the calendar full screen, with the course flow in a sheet over it. */
const PHONE = '(max-width: 639px)'
const usePhone = () => useSyncExternalStore(
  cb => { const m = matchMedia(PHONE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) },
  () => matchMedia(PHONE).matches,
)

type Picks = Record<string, Section>
type Added = { code: string; picks: Picks; tone: number }
type View =
  | { page: 'list' }
  | { page: 'course'; code: string }
  // fix: the section a conflict's Change starts on (it fits); from: the term a course is being moved out of
  | { page: 'pick'; code: string; step: number; picks: Picks; editing: boolean; fix?: Section; from?: string }
type Open = Exclude<View, { page: 'list' }>

const many = (code: string, i: number) => options(code, steps(code)[i]).length > 1
const meetingsOf = (picks: Picks) => Object.values(picks).flatMap(s => meetings(s[3]))

// A few courses already on the calendar, each section the first one that fits around the others.
const STARTING = ([['CSC225', 0], ['GRS200', 2], ['ASTR101', 1]] as const).reduce<Added[]>((list, [code, tone]) => {
  const picks: Picks = {}
  for (const t of steps(code)) {
    const taken = [...list.flatMap(a => meetingsOf(a.picks)), ...meetingsOf(picks)]
    picks[t] = options(code, t).find(s => !overlaps(meetings(s[3]), taken)) ?? options(code, t)[0]
  }
  return [...list, { code, picks, tone }]
}, [])

export function App() {
  const [term, setTermOnly] = useState('Fall 2026')
  const [week, setWeek] = useState(0)
  const setTerm = (t: string) => { setTermOnly(t); setWeek(0) }
  // One schedule per term; the starting courses are all Fall ones.
  const [schedules, setSchedules] = useState<Record<string, Added[]>>({ 'Fall 2026': STARTING })
  const added = schedules[term] ?? []
  const setAdded = (list: Added[]) => setSchedules(s => ({ ...s, [term]: list }))
  const [view, setView] = useState<View>({ page: 'list' })
  const [hover, setHover] = useState<Section | null>(null) // the section under the pointer (on phone: the one tapped), previewed on the calendar
  const phone = usePhone()
  const [query, setQuery] = useState('') // kept here so it survives a trip to a course and back
  const searchInput = useRef<HTMLInputElement>(null)
  const hint = useHint(term)
  const [undo, setUndo] = useState<{ term: string; entry: Added; to?: string } | null>(null) // the course just removed (or moved to `to`), for a few seconds
  useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 5000); return () => clearTimeout(t) }, [undo])
  const [searching, setSearching] = useState(false) // phone: the header's search field has become the page
  const [width, setWidth] = useState(() => Number(localStorage.getItem('sidebar-width')) || 357)
  const [dragging, setDragging] = useState(false)
  useEffect(() => localStorage.setItem('sidebar-width', String(width)), [width])
  // A conflict's Change opens with the section that fixes it already chosen (phone: tapping is choosing).
  useEffect(() => setHover(phone && view.page === 'pick' ? view.fix ?? null : null), [view]) // eslint-disable-line react-hooks/exhaustive-deps
  // The sections just put on the schedule pop from grey into their colour, once.
  const [pop, setPop] = useState<{ code: string; sections: string[] } | null>(null)
  useEffect(() => { if (!pop) return; const t = setTimeout(() => setPop(null), 1500); return () => clearTimeout(t) }, [pop])
  const fit = (w: number) => Math.min(520, Math.max(260, Math.round(w)))


  /**
   * Put a course on term `to`'s schedule with these picks, and show its page (now with Change sections and Remove).
   * Moving (`from` another term) takes it off that term, keeps its colour if it's free, and offers an undo.
   */
  function commit(code: string, picks: Picks, from?: string, to = term) {
    const list = schedules[to] ?? [], had = list.find(a => a.code === code), entry = from ? schedules[from]?.find(a => a.code === code) : undefined
    const tone = had?.tone ?? (entry && !list.some(a => a.tone % TONES.length === entry.tone % TONES.length) ? entry.tone : freeTone(list))
    setSchedules(s => ({ ...s, ...(from && { [from]: (s[from] ?? []).filter(a => a.code !== code) }), [to]: [...(s[to] ?? []).filter(a => a.code !== code), { code, picks, tone }] }))
    setPop({ code, sections: Object.values(picks).filter(p => had?.picks[p[0]]?.[1] !== p[1]).map(p => p[1]) })
    if (entry && from) setUndo({ term: from, entry, to })
    setView({ page: 'course', code })
  }
  /** Go to step i of a course's picker, filling in any step with only one section on the way; past the last step, add it. */
  function goTo(code: string, picks: Picks, i: number, from?: string, to = term) {
    const st = steps(code)
    while (i < st.length && !many(code, i)) picks = { ...picks, [st[i]]: options(code, st[i])[0] }, i++
    if (i < st.length) setView({ page: 'pick', code, step: i, picks, editing: false, from })
    else commit(code, picks, from, to)
  }
  /** Back from step i: the nearest earlier step with a real choice, else the course page (a move that's backed out of goes home). */
  function back(code: string, picks: Picks, i: number, from?: string) {
    while (--i >= 0) if (many(code, i)) return setView({ page: 'pick', code, step: i, picks, editing: false, from })
    leave({ page: 'course', code })
  }
  /** Leave the flow for v; a move in progress is called off, back to the term it started from. */
  const leave = (v: View) => { if (view.page === 'pick' && view.from) { const from = view.from; setTermOnly(from); setWeek(w => Math.min(w, TERMS[from][1] - 1)) } setView(v) }
  /** Move the open course to another term: the term switches, and its sections are chosen there (they differ by term). */
  const move = (to: string) => {
    if (view.page !== 'course') return
    const from = term, code = view.code
    const go = () => { setTermOnly(to); setWeek(w => Math.min(w, TERMS[to][1] - 1)); goTo(code, {}, 0, from, to) }
    // Phone, nothing to choose: the tray drops first, then the term switches and the course lands (with its pop).
    if (phone && !steps(code).some((_, i) => many(code, i))) close(() => { go(); setView({ page: 'list' }) })
    else go()
  }

  const picking = view.page === 'pick' ? view : null
  const previewPicks = picking && (hover ? { ...picking.picks, [hover[0]]: hover } : picking.picks)
  // Changing one section (editing) greys only that one; the rest of the course keeps its colour.
  const only = picking?.editing ? steps(picking.code)[picking.step] : null
  const tone = (a: Added) => TONES[a.tone % TONES.length]
  const events = [
    ...added.flatMap(a => a.code !== picking?.code ? blocks(a.code, a.picks, tone(a), false)
      : only ? blocks(a.code, Object.fromEntries(Object.entries(a.picks).filter(([k]) => k !== only)), tone(a), false) : []),
    ...(picking && previewPicks ? blocks(picking.code, only ? { [only]: previewPicks[only] } : previewPicks, PREVIEW, true) : []),
  ]
  // Just landed: numbered across the week, so each block's drops fly at their own angles.
  events.filter(e => pop && !e.preview && e.course === pop.code && pop.sections.includes(e.section))
    .sort((a, b) => a.day - b.day || a.start - b.start).forEach((e, i) => { e.pop = i })

  // Esc steps out of the flow from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && close()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [view]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Closes the course tray: on the phone it drops away first (Family's quick exit), then the flow goes back to the list. */
  const close = (then = () => leave({ page: 'list' })) => {
    const el = document.querySelector<HTMLElement>('section[aria-label=Courses]')
    if (!el) return then()
    if (el.inert) return // already on its way out
    el.inert = true
    el.animate({ translate: '0 110%' }, { duration: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dur-overlay')), easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }).finished.then(then)
  }
  const remove = (code: string) => {
    const entry = added.find(a => a.code === code)
    close(() => {
      setAdded(added.filter(a => a.code !== code))
      setView({ page: 'list' })
      if (entry) setUndo({ term, entry })
    })
  }
  const change = (code: string, type: string, fix?: Section) => {
    // Straight into that course's picker for the step; choosing a section saves it.
    const a = added.find(x => x.code === code)
    if (a) setView({ page: 'pick', code, step: steps(code).indexOf(type), picks: a.picks, editing: true, fix })
  }
  /** Tapping a class changes its section, when there's another to choose; otherwise it opens the course. */
  const edit = (code: string, type: string) => options(code, type).length > 1 ? change(code, type) : setView({ page: 'course', code })
  /** Another section of this type that fits around everything else on the schedule (waitlists skipped), if there is one. */
  const fixFor = (code: string, type: string) => {
    const a = added.find(x => x.code === code)
    if (!a) return undefined
    const taken = [...added.filter(x => x !== a).flatMap(x => meetingsOf(x.picks)), ...meetingsOf(Object.fromEntries(Object.entries(a.picks).filter(([t]) => t !== type)))]
    return options(code, type).find(s => s[1] !== a.picks[type]?.[1] && !seats(s[2]).waitlist && !overlaps(meetings(s[3]), taken))
  }
  const conflictProps = { change: (c: string, t: string) => change(c, t, fixFor(c, t)), fits: (c: string, t: string) => !!fixFor(c, t), edit, adding: !!picking && !picking.editing }
  const listProps = {
    term, setTerm, schedules, query, setQuery, phone, input: searchInput, hint, searching,
    onSearch: () => setSearching(true),
    onClose: () => { setQuery(''); searchInput.current?.blur(); setSearching(false) },
    open: (code: string) => { searchInput.current?.blur(); setSearching(false); leave({ page: 'course', code }) },
  }
  const flow = view.page === 'list' ? (
    <div key="list" className="anim-swap flex min-h-0 flex-1 flex-col">
      <CourseList {...listProps} />
    </div>
  ) : (
    <Tray
      view={view}
      phone={phone}
      selected={hover}
      added={added.some(a => a.code === view.code)}
      others={added.filter(a => a.code !== view.code).flatMap(a => meetingsOf(a.picks))}
      setView={v => (v.page === 'list' ? close() : setView(v))}
      setHover={setHover}
      choose={() => goTo(view.code, {}, 0)}
      back={() => view.page === 'pick' && (view.editing ? setView({ page: 'course', code: view.code }) : back(view.code, view.picks, view.step, view.from))}
      pick={s => {
        if (view.page !== 'pick') return
        // Choosing the last section saves the course; changing one section (editing) saves straight away.
        const picks = { ...view.picks, [s[0]]: s }
        const last = !steps(view.code).some((_, i) => i > view.step && many(view.code, i))
        // Phone: a change or a move lands on the week: the tray drops away, then the new sections pop into colour.
        if (phone && (view.editing || (view.from && last))) return close(() => { commit(view.code, picks, view.from); setView({ page: 'list' }) })
        view.editing ? commit(view.code, picks) : goTo(view.code, picks, view.step + 1, view.from)
      }}
      term={term}
      moveTo={added.some(a => a.code === view.code) ? COURSES[view.code].offered.filter(t => t !== term && TERMS[t] && !schedules[t]?.some(a => a.code === view.code)) : []}
      move={move}
      remove={() => remove(view.code)}
    />
  )

  if (phone) {
    return (
      <div className="relative h-full overflow-hidden bg-background text-foreground">
        <PhoneCalendar
          term={term} setTerm={t => { if (t !== term && view.page !== 'list') close(() => setView({ page: 'list' })); setTerm(t) }} week={week} setWeek={setWeek} events={events} {...conflictProps} openSearch={() => searchInput.current?.focus()}
          searching={searching} trayOpen={view.page !== 'list'}
          search={<CourseList {...listProps} part="field" />}
          list={<CourseList {...listProps} part="list" />}
        />
        {/* Choosing a course happens in a tray over the calendar, as tall as it needs to be, so previews stay in sight. */}
        {view.page !== 'list' && (
          <section
            aria-label="Courses"
            className="anim-tray fixed inset-x-[1rem] bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 isolate flex max-h-[62dvh] flex-col overflow-hidden rounded-tray bg-card text-card-foreground shadow-ui-lg"
          >
            {flow}
          </section>
        )}
        {undo && view.page === 'list' && (
          <div
            key={undo.entry.code}
            role="status"
            className="anim-pop-in fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-pill bg-primary py-1.5 pr-1.5 pl-4 whitespace-nowrap text-primary-foreground shadow-ui-lg"
          >
            {undo.to ? `Moved ${COURSES[undo.entry.code].code} to ${undo.to}` : `Removed ${COURSES[undo.entry.code].code}`}
            <Button
              variant="secondary" size="md" className="rounded-pill font-strong"
              onClick={() => {
                const { term: back, entry, to } = undo
                setSchedules(s => ({ ...s, ...(to && { [to]: (s[to] ?? []).filter(a => a.code !== entry.code) }), [back]: [...(s[back] ?? []).filter(a => a.code !== entry.code), entry] }))
                if (to) setTerm(back)
                setUndo(null)
              }}
            >
              Undo
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex h-full bg-background text-foreground">
      <aside style={{ width }} className="relative flex shrink-0 flex-col border-r-(length:--border-width) border-border">
        {/* Drag the divider to resize; arrow keys nudge it, double-click resets. The width is remembered. */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuenow={width}
          aria-valuemin={260}
          aria-valuemax={520}
          tabIndex={0}
          data-dragging={dragging || undefined}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true) }}
          onPointerMove={e => dragging && setWidth(fit(e.clientX))}
          onPointerUp={() => setDragging(false)}
          onDoubleClick={() => setWidth(357)}
          onKeyDown={e => { const d = ({ ArrowLeft: -10, ArrowRight: 10 } as Record<string, number>)[e.key]; if (d) setWidth(w => fit(w + d)) }}
          className="group focus-ring absolute inset-y-0 -right-1.5 z-10 w-3 cursor-col-resize touch-none select-none after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:transition-colors hover:after:bg-ring data-dragging:after:bg-ring"
        >
          <span className="pointer-events-none absolute top-3 left-4 hidden rounded-md bg-primary px-2 py-1 text-base text-primary-foreground tabular-nums shadow-ui-md group-hover:block group-data-dragging:block">
            {width}px
          </span>
        </div>
        {flow}
      </aside>
      <Calendar
        term={term}
        week={week}
        setWeek={setWeek}
        events={events}
        {...conflictProps}
      />

    </div>
  )
}

/* ---------- Sidebar: course list ---------- */


/** The empty search box cycles through real courses as hints, like A12. One clock, so the phone's bar and field agree. */
function useHint(term: string) {
  const [tick, setTick] = useState(0)
  useEffect(() => { const t = setInterval(() => setTick(n => n + 1), 3000); return () => clearInterval(t) }, [])
  const courses = Object.values(COURSES).filter(c => c.offered.includes(term)).sort((a, b) => a.code.localeCompare(b.code))
  return !courses.length ? 'No courses' : tick === 0 ? 'Find a course' : [courses[(tick * 7) % courses.length].code, courses[(tick * 11) % courses.length].title][tick % 2]
}

function CourseList({ term, setTerm, schedules, query, setQuery, phone, input, hint, searching, part, onSearch, onClose, open }: {
  term: string; setTerm: (t: string) => void; schedules: Record<string, Added[]>; hint: string; searching?: boolean
  part?: 'field' | 'list' // phone: the field sits in the calendar's header, the list is the search page under it
  query: string; setQuery: (q: string) => void; phone: boolean; input: React.RefObject<HTMLInputElement | null>
  onSearch: () => void; onClose: () => void; open: (code: string) => void
}) {
  const added = schedules[term] ?? []
  const courses = useMemo(
    () => Object.entries(COURSES).filter(([, c]) => c.offered.includes(term)).sort(([a], [b]) => a.localeCompare(b)),
    [term],
  )
  const q = query.trim().toLowerCase()
  const matches = q ? courses.filter(([k, c]) => `${k} ${c.code} ${c.title}`.toLowerCase().includes(q)) : courses
  const shown = matches

  // ⌘K (or /) jumps to the search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && document.activeElement === document.body)) e.preventDefault(), input.current?.focus()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  const terms = (
    <Select value={term} onValueChange={v => v && setTerm(v)}>
      <SelectTrigger size="lg" aria-label="Term" className="focus-ring min-w-0 gap-1.5 rounded-pill! border-transparent! bg-muted! px-4 font-strong shadow-none! [&>[data-slot=select-icon]]:hidden">
        <SelectValue />
        <Icon name="chevron-down" className="size-3.5 text-muted-foreground" />
      </SelectTrigger>
      {/* Family-style menu: a roomy white card with one row per term. */}
      <SelectContent side="bottom" align="end" sideOffset={8} className="min-w-52 rounded-xl! border-transparent! shadow-ui-lg [&>[data-slot=select-list]]:p-1.5">
        {Object.keys(TERMS).map(t => (
          <SelectItem key={t} value={t} className="h-11 rounded-lg pr-10 pl-3 text-base font-medium data-highlighted:bg-muted [&_[data-slot=select-item-indicator]]:right-3.5">
            {t}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
  const search = (
    <div className="group relative w-full">
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={input}
        type="search"
        aria-label="Find a course"
        value={query}
        disabled={!courses.length}
        enterKeyHint="go"
        onFocus={onSearch}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') phone ? onClose() : (setQuery(''), e.currentTarget.blur())
          if (e.key === 'Enter' && shown.length) open(shown[0][0])
        }}
        className={cn(
          'peer h-control-lg rounded-lg! border-transparent! bg-muted! pr-10 pl-10 text-base focus:border-input! focus:bg-background! [&::-webkit-search-cancel-button]:hidden',
          searching && 'border-input! bg-background!', // phone: the search page's field stays lit while the keyboard is down
        )}
      />
      {!query && (
        <span key={hint} className="anim-swap pointer-events-none absolute inset-y-0 right-10 left-10 flex items-center text-base text-muted-foreground">
          <span className="truncate">{hint}</span>
        </span>
      )}
      {query && (
        <button
          aria-label="Clear search"
          onPointerDown={e => e.preventDefault()}
          onClick={() => setQuery('')}
          className="interactive focus-ring absolute top-1/2 right-1.5 flex size-control-sm -translate-y-1/2 items-center justify-center rounded-pill text-muted-foreground hover:text-foreground"
        >
          <Icon name="x" className="size-3.5" />
        </button>
      )}
    </div>
  )

  const list = (
      <ScrollArea className="flex-1">
        <div className="flex flex-col px-2 pt-2 pb-4">
          {shown.map(([k, c]) => (
            <button key={k} onClick={() => open(k)} className="interactive focus-ring flex flex-col rounded-lg px-3 py-3.5 text-left hover:bg-accent">
              <span className="flex h-6 items-center justify-between gap-2">
                <span className="text-base leading-6 font-strong">{c.code}</span>
                {added.some(a => a.code === k) && <OnSchedule />}
              </span>
              <span className="text-base leading-6">{c.title}</span>
            </button>
          ))}
          {!shown.length && (
            <p className="px-3 py-6 text-base text-muted-foreground">
              {courses.length ? `No courses match “${query.trim()}”.` : `No courses are offered in ${term}.`}
            </p>
          )}
        </div>
      </ScrollArea>
  )

  if (part === 'list') return list
  if (part === 'field') return (
    // Cancel slides in beside the field when it becomes the search page.
    <div className="flex shrink-0 items-center px-3.5 pt-1 pb-2">
      {search}
      <div className={cn('grid shrink-0 ease-sheet transition-[grid-template-columns,opacity]', searching ? 'grid-cols-[1fr]' : 'grid-cols-[0fr] opacity-0')}>
        <div className="overflow-hidden">
          <button
            tabIndex={searching ? 0 : -1}
            onClick={onClose}
            className="interactive focus-ring ml-1 h-control-lg rounded-lg px-2 text-base font-medium whitespace-nowrap"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="flex h-18 shrink-0 items-center justify-between gap-3 px-5">
        <h1 className="text-title font-strong">Courses</h1>
        {terms}
      </div>
      <div className="box-content flex h-14 shrink-0 items-end px-5 pt-px">{search}</div>
      {list}
    </>
  )
}

/** Lochie's status pill: a filled check in a soft green pill, popping in when a course lands on the schedule. */
function OnSchedule() {
  return (
    <Badge variant="success" className="anim-pop-in gap-1.5 py-0.5 pr-2.5 pl-1 text-base font-medium">
      <span className="flex size-4 items-center justify-center rounded-pill bg-success text-background">
        <Icon name="check" className="size-2.5!" />
      </span>
      On schedule
    </Badge>
  )
}

/* ---------- The flow in the sidebar: the course page, then one page per section choice ---------- */

function RoundButton({ icon, label, className, ...props }: { icon: 'chevron-left' | 'x'; label: string } & React.ComponentProps<typeof Button>) {
  return (
    <Button variant="secondary" size="icon" aria-label={label} {...props} className={cn('rounded-pill text-muted-foreground', className)}>
      <Icon name={icon} />
    </Button>
  )
}

function Tray({ view, phone, selected, added, others, setView, setHover, choose, back, pick, remove, term, moveTo, move }: {
  view: Open; phone: boolean; selected: Section | null; added: boolean; others: ReturnType<typeof meetings>
  setView: (v: View) => void; setHover: (s: Section | null) => void
  choose: () => void; back: () => void; pick: (s: Section) => void; remove: () => void
  term: string; moveTo: string[]; move: (to: string) => void // the other terms this course is offered in, to move it to
}) {
  const c = COURSES[view.code]
  /** What a section of this type must fit around: the other courses, plus this course's picks for its other steps. */
  const besides = (picks: Picks, type: string) => [...others, ...meetingsOf(Object.fromEntries(Object.entries(picks).filter(([t]) => t !== type)))]
  const real = steps(view.code).filter((_, i) => many(view.code, i)) // the steps with a real choice, for the progress dashes
  const at = view.page === 'pick' ? real.indexOf(steps(view.code)[view.step]) : -1
  const key = view.page === 'pick' ? `pick-${view.code}-${view.step}` : `${view.page}-${view.code}`
  const [shaking, setShaking] = useState<string | null>(null) // a waitlisted section just tapped (phone)
  const [peek, setPeek] = useState<Open | null>(null) // phone: a section was just tapped (in this very view: any navigation clears it), so the tray shrinks to show the week behind it
  // (Only while the tapped section belongs to this step: moving on to the next step opens its full list.)
  const shrunk = phone && view.page === 'pick' && peek === view && selected?.[0] === steps(view.code)[view.step]
  // Family's tray morph (phone): when the content changes (course → sections, one step to the next, shrinking to the
  // pick and back) the tray springs from the height it had to the one it has now, and the content it's leaving fades
  // out over the new, which swaps in. The tray is as tall as its content, so its height can't simply transition.
  const top = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const order = view.page === 'course' ? -1 : view.step // forward (higher) or back: which way the content scales
  const was = useRef<{ height: number; html: string; top: number; order: number; shrunk: boolean } | null>(null)
  useLayoutEffect(() => {
    const el = top.current?.closest('section'), old = was.current, body = content.current
    if (!phone || !el || !old || !body) return
    const css = getComputedStyle(document.documentElement)
    const spring = { id: 'morph', duration: parseFloat(css.getPropertyValue('--dur-spring')), easing: css.getPropertyValue('--ease-spring') }
    // A tap mid-morph springs on from wherever the tray is now, not from where it last settled.
    const running = el.getAnimations().filter(a => a.id === 'morph')
    const from = running.length ? el.offsetHeight : old.height
    running.forEach(a => a.cancel())
    const to = el.offsetHeight
    el.dataset.rest = String(to) // its height at rest (mid-morph, offsetHeight reads the animated one)
    if (to !== from) el.animate([{ height: `${from}px` }, { height: `${to}px` }], spring)
    // Forward, the new content grows in from a touch smaller and the old grows away; back, the reverse (Family 01, 13).
    // Shrinking to the pick and back keeps the same card on screen, so that's a plain crossfade.
    const dir = old.shrunk !== shrunk ? 0 : Math.sign(order - old.order)
    body.style.setProperty('--morph-from', String(dir > 0 ? 0.91 : dir < 0 ? 1.09 : 1))
    el.querySelectorAll(':scope > [data-ghost]').forEach(g => g.remove())
    const ghost = document.createElement('div')
    ghost.innerHTML = old.html
    ghost.firstElementChild?.classList.remove('anim-swap', 'anim-morph')
    ghost.dataset.ghost = ''; ghost.inert = true
    Object.assign(ghost.style, { position: 'absolute', insetInline: '0', top: `${old.top}px`, pointerEvents: 'none' })
    ghost.setAttribute('aria-hidden', 'true')
    el.prepend(ghost) // under the header and the footer, which paint over it (positioned, later in the tray)
    ghost.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 1 + 0.1 * dir }], { duration: parseFloat(css.getPropertyValue('--dur-overlay')), easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'forwards' }).onfinish = () => ghost.remove()
    was.current = { ...old, height: to }
  }, [shrunk, key]) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = top.current?.closest('section'), body = content.current
    if (!el || !body) return
    // Where the content sits, from layout (the tray's rise and the press scale would skew a measured rect).
    let y = 0
    for (let n: HTMLElement | null = body; n && n !== el; n = n.offsetParent as HTMLElement | null) y += n.offsetTop
    const port = body.closest<HTMLElement>('[data-slot=scroll-area-viewport]')
    // Mid-morph the tray reads its animated height, not its real one: keep the last settled height.
    const morphing = el.getAnimations().some(a => a.id === 'morph')
    was.current = { height: morphing && was.current ? was.current.height : el.offsetHeight, html: body.outerHTML, top: y - (port?.scrollTop ?? 0), order, shrunk }
  })
  // A tray that rises arrives drawn: its content's own fade-ins finish at once (the rise itself is left alone).
  useLayoutEffect(() => {
    const el = top.current?.closest('section')
    el?.getAnimations({ subtree: true }).filter(a => (a.effect as KeyframeEffect | null)?.target !== el).forEach(a => a.finish())
  }, [])

  // The course page shows its title in the body.
  const visibleTitle = view.page === 'pick'
  let title: string, body: ReactNode, footer: ReactNode
  if (view.page === 'course') {
    title = `${c.code}: ${c.title}`
    body = (
      <div className={cn('flex flex-col gap-6', phone ? 'pb-[1.5rem]' : 'pb-5 pt-3')}>
        <div className="flex flex-col gap-1">
          <span className="text-base font-strong text-muted-foreground">{c.code}</span>
          <span className="text-title font-strong text-balance">{c.title}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* With nothing to choose (one section per step) the course is simply added; once added, there's nothing to change. */}
          {(real.length > 0 || !added) && (
            <Button size="lg" onClick={choose} className={cn('flex-1 rounded-pill', phone && 'h-[3rem]')}>{!real.length ? 'Add to schedule' : added ? 'Change sections' : 'Choose sections'}</Button>
          )}
          {added && <Button variant="secondary" size="lg" onClick={remove} className={cn('flex-1 rounded-pill', phone && 'h-[3rem]')}>Remove</Button>}
          {/* Quiet and only when it can happen: a course offered in another term can move there (its sections are chosen anew). */}
          {moveTo.map(t => <Button key={t} variant="ghost" size="lg" onClick={() => move(t)} className={cn('basis-full rounded-pill text-muted-foreground', phone && 'h-[2.5rem]')}>Move to {t}</Button>)}
        </div>
        {c.description.map(p => <p key={p} className="text-base">{p}</p>)}
      </div>
    )
    footer = null
  } else {
    const type = steps(view.code)[view.step]
    title = `Choose a ${type.toLowerCase()}`
    // On phone there's no hover: tapping a section previews it on the calendar, and the button below commits it.
    const chosen = selected ?? view.picks[type]
    const last = !steps(view.code).some((_, i) => i > view.step && many(view.code, i))
    body = (
      <div className="flex flex-col gap-[0.75rem] pb-5" onPointerLeave={() => !phone && setHover(null)}>
        {/* Phone, a section just tapped: the tray keeps only that row, so the week shows behind it. Tapping the row brings the list back. */}
        {options(view.code, type).filter(s => !shrunk || s[1] === chosen?.[1]).map(s => {
          const conflict = overlaps(meetings(s[3]), besides(view.picks, type))
          const seat = seats(s[2])
          const picked = (phone ? chosen : view.picks[type])?.[1] === s[1]
          const tag = seat.waitlist ? <Badge variant="secondary" className="bg-foreground/6"><Icon name="hourglass" />Waitlist {seat.waitlist}</Badge>
            : conflict ? <Badge variant="destructive"><Icon name="warning" />Conflict</Badge>
            : seat.left ? <Badge variant="warning"><Icon name="user" />{seat.left} left</Badge>
            : null
          return (
            <button
              key={s[1]}
              disabled={!phone && !!seat.waitlist}
              aria-disabled={!!seat.waitlist || undefined}
              // A waitlisted section can't be chosen; on phone, tapping it shakes the row rather than doing nothing.
              onClick={() => (shrunk ? setPeek(null) : seat.waitlist ? setShaking(s[1]) : phone ? (setHover(s), setPeek(view)) : pick(s))}
              onAnimationEnd={() => setShaking(null)}
              onPointerEnter={e => !phone && e.pointerType === 'mouse' && !seat.waitlist && setHover(s)}
              onFocus={() => !phone && setHover(s)}
              className={cn(
                'interactive focus-ring flex items-center gap-3 rounded-[1rem] bg-muted px-[1rem] py-[0.875rem] text-left enabled:hover:bg-secondary-hover disabled:cursor-not-allowed disabled:opacity-(--disabled-opacity) aria-disabled:opacity-(--disabled-opacity)',
                // Chosen: the card keeps its fill and gets a black ring just outside it, with a gap (Family's selected chip).
                picked && !shrunk && 'shadow-[0_0_0_2.5px_var(--color-background),0_0_0_4.5px_var(--color-foreground)]',
                shaking === s[1] && 'anim-shake',
              )}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex h-6 items-center justify-between gap-2">
                  <span className="text-base leading-6 font-strong">{s[1]}</span>
                  {tag}
                </span>
                {/* A long row wraps at the dot, never inside the time. */}
                {when(s[3]).map(w => { const [d, t] = w.split(' · '); return <span key={w} className="text-base leading-6">{t ? <>{d} · <span className="whitespace-nowrap">{t}</span></> : w}</span> })}
              </span>
              {shrunk ? <span className="flex size-[1.375rem] shrink-0 items-center justify-center"><Icon name="chevron-up" className="size-4 text-muted-foreground" /></span> : (
                <span className={cn('anim-toggle flex size-[1.375rem] shrink-0 items-center justify-center rounded-pill border-2 border-foreground/12', picked && 'border-primary bg-primary text-primary-foreground')}>
                  {picked && <Icon name="check" className="size-[0.75rem]" />}
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
    footer = phone && (
      <Button
        size="lg"
        disabled={!chosen || (view.editing && chosen[1] === view.picks[type]?.[1])}
        onClick={() => chosen && pick(chosen)}
        className="h-[3rem] flex-1 rounded-pill [--disabled-opacity:0.3]"
      >
        {view.editing || (last && added) ? 'Save' : last && view.from ? `Move to ${term}` : last ? 'Add to schedule' : 'Next'}
      </Button>
    )
  }

  return (
    <>
      {/* A course page in the phone's tray has only its close: it floats in the corner, and the course name leads. */}
      <div ref={top} className={cn('relative flex shrink-0 items-center gap-3', phone ? 'px-[1.5rem] pt-[1.5rem]' : 'h-18 px-5', phone && view.page === 'course' && 'absolute top-0 right-0 z-10')}>
        {/* In the phone's tray a course page has nothing to go back to: it closes. */}
        {!(phone && view.page === 'course') && (
          <RoundButton icon="chevron-left" label={view.page === 'course' ? 'All courses' : 'Back'} className={cn(phone && 'anim-morph [--morph-from:0.91]')} onClick={view.page === 'course' ? () => setView({ page: 'list' }) : back} />
        )}
        <h2 key={view.page} className={cn(phone ? 'anim-morph' : 'anim-swap', 'flex min-w-0 flex-1 gap-[0.25em] overflow-hidden text-base font-strong', phone && 'text-[1.125rem] leading-6', !visibleTitle && 'sr-only')}>
          {/* Between steps only the last word changes ("Choose a lecture" → "lab"), so only it morphs. */}
          {/* Changing: "CSC 225 lab"; moving: "Spring 2027 lecture"; adding: "Choose a lecture". The type word never truncates. */}
          {view.page === 'pick' ? <><span className="truncate">{view.editing ? c.code : view.from ? term : 'Choose a'}</span><span key={key} className={cn(phone ? 'anim-morph' : 'anim-swap', 'inline-block shrink-0')}>{steps(view.code)[view.step].toLowerCase()}</span></> : title}
        </h2>
        {at >= 0 && !(view.page === 'pick' && view.editing) && ( // a single change from the course page isn't a series of steps
          <span aria-label={`Step ${at + 1} of ${real.length}`} className="ml-auto flex gap-1">
            {real.map((s, i) => <span key={s} className={cn('anim-toggle h-1 w-3 rounded-pill', i <= at ? 'bg-foreground' : 'bg-border', i === at && 'w-5')} />)}
          </span>
        )}
        {(visibleTitle || phone) && <RoundButton icon="x" label="Close" className="ml-auto" onClick={() => setView({ page: 'list' })} />}
      </div>
      {/* On the phone the list scrolls inside the tray (as a flex item it can shrink), fading out above Next while there's more. */}
      <ScrollArea className={cn('flex min-h-0 flex-1 flex-col', phone && '[&>[data-slot=scroll-area-viewport]]:[mask-image:linear-gradient(to_bottom,#000_calc(100%_-_min(1.5rem,var(--scroll-area-overflow-y-end,0px))),transparent)]')}>
        <div key={`${key}${shrunk ? '-shrunk' : ''}`} ref={content} className={cn('relative', phone ? 'anim-morph px-[1.5rem]' : 'anim-swap px-5', phone ? (view.page === 'course' ? 'pt-[1.875rem]' : 'pt-[1rem]') : 'pt-2')}>{body}</div>
      </ScrollArea>
      {footer && <div className={cn('relative flex shrink-0 gap-2 bg-card pt-3', phone ? 'anim-morph px-[1.5rem] pb-[1.5rem] [--morph-from:0.91]' : 'px-5 pb-5')}>{footer}</div>}
    </>
  )
}

/* ---------- Calendar (static) ---------- */

type Block = { key: string; day: number; start: number; end: number; course: string; code: string; type: string; section: string; tone: string; preview: boolean; pop?: number }

/** One block per meeting; previews (sections being chosen) are dashed until they're added. */
function blocks(code: string, picks: Picks, tone: string, preview: boolean): Block[] {
  return Object.values(picks).flatMap(s => meetings(s[3]).map(m => ({
    ...m, key: `${code}-${s[1]}-${m.day}-${m.start}`, course: code, code: COURSES[code].code, type: s[0], section: s[1], tone, preview,
  })))
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
/** Calendar times are tight: "8:30–9:50 AM", "11:30 AM–12:50 PM". */
const span = (start: number, end: number) => range(start, end).replace(' – ', '–')
/** Tighter still for phone blocks: "2:30". */
const clock = (min: number) => `${(Math.floor(min / 60) + 11) % 12 + 1}:${String(min % 60).padStart(2, '0')}`
const at = (min: number) => `${((min - DAY[0]) / (DAY[1] - DAY[0])) * 100}%`
const HOURS = Array.from({ length: (DAY[1] - DAY[0]) / 60 }, (_, i) => DAY[0] / 60 + i)

/**
 * Each day's blocks, placed. Meetings that overlap form a run (a conflict); the earliest keeps the full width and each
 * later one starts further in (half way for two), edged in the page colour, so the start of every card stays readable.
 */
function place(events: Block[], gap: number) {
  return DAYS.map((_, day) => clusters(events.filter(e => e.day === day)).flatMap(r => {
    const run = [...r].sort((a, b) => a.start - b.start || b.end - a.end || a.key.localeCompare(b.key))
    return run.map((e, i) => ({
      e, i, run, conflict: run.length > 1,
      style: {
        top: at(e.start), height: at(DAY[0] + e.end - e.start), right: gap,
        left: i ? `calc(${(i / run.length) * 100}% + ${gap - 1}px)` : gap,
        zIndex: run.length > 1 ? 1 + i : undefined,
      },
    }))
  }))
}

/** Seven drops around a block: an angle and size each, uneven so they read as a splash. */
const DROPS = [[8, 18], [52, 12], [97, 16], [150, 20], [205, 11], [251, 15], [312, 13]]

/** A section landing: its colour floods in, the block swells and settles, and drops fly out from behind it (index.css, land-*). */
function Landing({ e, style, small }: { e: Block; style: React.CSSProperties; small?: boolean }) {
  const size = small ? 0.7 : 1
  return (
    <div aria-hidden style={style} className="pointer-events-none absolute motion-reduce:hidden">
      {DROPS.map(([angle, d], i) => {
        const a = (angle + e.pop! * 40) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a)
        const edge = 50 / Math.max(Math.abs(x), Math.abs(y)) // from the centre to the block's edge, in % of its sides
        return <span key={i} className={cn('land-drop absolute rounded-pill', e.tone)} style={{
          left: `${50 + x * edge}%`, top: `${50 + y * edge}%`, width: d * size, height: d * size,
          '--dx': `${x * 22 * size}px`, '--dy': `${y * 22 * size}px`, // as far out as it starts in
        } as React.CSSProperties} />
      })}
      <div className="land-swell absolute inset-0 rounded-[6px] bg-[#f0f0f0]">
        <div className={cn('land-flood absolute inset-0 rounded-[6px]', e.tone)} />
      </div>
    </div>
  )
}

/** A conflict, named: the day and overlap, then each side with a way to change it. */
function ConflictCard({ day, run, change, fits, adding, onClose }: {
  day: number; run: Block[]; change: (course: string, type: string) => void; fits: (course: string, type: string) => boolean
  adding: boolean // a course is being added: changing another now would lose it, so the card only explains
  onClose?: () => void // the phone's tray: a title row with a close, like the other trays
}) {
  const s = Math.max(...run.map(x => x.start)), e = Math.min(...run.map(x => x.end)) // the overlap (a chain of three may have none in common)
  const label = <span className={cn('flex items-center gap-1.5 font-strong text-conflict', onClose ? 'text-[1.125rem] leading-6' : 'text-base')}><Icon name="warning" />Conflict</span>
  return (
    <>
      <div className="flex flex-col">
        {onClose ? <div className="flex items-center justify-between">{label}<RoundButton icon="x" label="Close" onClick={onClose} /></div> : label}
        <span className="text-base text-muted-foreground">{WEEKDAYS[day]} · {s < e ? span(s, e) : span(Math.min(...run.map(x => x.start)), Math.max(...run.map(x => x.end)))}</span>
      </div>
      <div className="flex flex-col gap-[0.75rem]">
        {run.map(x => {
          const kind = x.type.toLowerCase()
          const offer = !x.preview && !adding && fits(x.course, x.type)
          return (
            <div key={x.key} className={cn('flex items-center gap-3 rounded-[1rem] bg-muted py-2.5 pl-[1rem]', offer ? 'pr-2.5' : 'pr-[1rem]')}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-base leading-6 font-strong">{x.code}</span>
                <span className="truncate text-base leading-6 text-muted-foreground">{x.type} {x.section}</span>
              </span>
              {x.preview
                ? <span className="shrink-0 text-base text-muted-foreground">Choosing now</span>
                // Only a change that works is offered: another section that fits around everything else.
                : adding ? null : offer
                  ? <Button size="md" className="shrink-0 rounded-pill text-base" onClick={() => change(x.course, x.type)}>Change {kind}</Button>
                  : <span className="shrink-0 text-base text-muted-foreground">No other {kind} fits</span>}
            </div>
          )
        })}
      </div>
    </>
  )
}

/** Every week of the term at a glance; pick one to jump there. */
function WeekGrid({ term, week, choose }: { term: string; week: number; choose: (w: number) => void }) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {Array.from({ length: TERMS[term][1] }, (_, w) => {
        const mon = mondayOf(term, w)
        return (
          <button
            key={w}
            onClick={() => choose(w)}
            aria-current={w === week || undefined}
            className={cn(
              'interactive focus-ring flex flex-col rounded-lg px-3 py-2 text-left hover:bg-muted',
              w === week && 'bg-primary text-primary-foreground hover:bg-primary',
            )}
          >
            <span className="text-base leading-6 font-medium">Week {w + 1}</span>
            <span className={cn('text-base leading-6 text-muted-foreground', w === week && 'text-primary-foreground/70')}>{month(mon)} {mon.getDate()}</span>
          </button>
        )
      })}
    </div>
  )
}

function Calendar({ term, week, setWeek, events, change, fits, edit, adding }: {
  term: string; week: number; setWeek: (w: number) => void; events: Block[]; change: (course: string, type: string) => void
  fits: (course: string, type: string) => boolean; edit: (course: string, type: string) => void; adding: boolean
}) {
  const [weeksOpen, setWeeksOpen] = useState(false)
  const [card, setCard] = useState<string | null>(null) // the conflicting block whose card is open
  const monday = mondayOf(term, week)
  const today = new Date().toDateString()
  const last = TERMS[term][1] - 1
  const placed = place(events, 4)
  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-18 shrink-0 items-center justify-between gap-4 px-5">
        <h1 key={`${term}-${week}`} className="anim-swap text-title font-strong">{weekLabel(monday)}</h1>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="lg" onClick={() => setWeek(thisWeek(term))} className="rounded-pill font-strong">Today</Button>
          <Button variant="secondary" size="icon-lg" aria-label="Previous week" disabled={week === 0} onClick={() => setWeek(week - 1)} className="rounded-pill">
            <Icon name="chevron-left" />
          </Button>
          <Button variant="secondary" size="icon-lg" aria-label="Next week" disabled={week === last} onClick={() => setWeek(week + 1)} className="rounded-pill">
            <Icon name="chevron-right" />
          </Button>
          <Popover open={weeksOpen} onOpenChange={setWeeksOpen}>
            <PopoverTrigger render={<Button variant="secondary" size="lg" className="rounded-pill font-strong" />}>
              <Icon name="grid" />Weeks
            </PopoverTrigger>
            <PopoverContent side="bottom" align="end" sideOffset={8} className="w-88 rounded-xl! border-transparent! p-1.5! shadow-ui-lg">
              <WeekGrid term={term} week={week} choose={w => { setWeek(w); setWeeksOpen(false) }} />
            </PopoverContent>
          </Popover>
        </div>
      </header>
      <div className="grid min-h-0 flex-1 overflow-x-clip grid-cols-[3.25rem_repeat(5,minmax(0,1fr))] grid-rows-[auto_minmax(0,1fr)] border-t-(length:--border-width) border-border">
        <div />
        {DAYS.map((d, i) => {
          const date = addDays(monday, i)
          const now = date.toDateString() === today
          return (
            <div key={d} className="flex h-14 items-center gap-1 border-l-(length:--border-width) border-border pl-[12px] text-axis whitespace-nowrap">
              {/* As on the phone: small, and starting where the class names below it start (gap 4px + its padding). */}
              <span className={now ? 'font-medium' : 'text-muted-foreground'}>{d}</span>
              <span className="font-strong tabular-nums">{date.getDate()}</span>
            </div>
          )
        })}
        <div className="flex flex-col">
          {HOURS.map(h => (
            <div key={h} className="relative flex-1">
              <span className="absolute top-0 right-2 -translate-y-1/2 text-axis whitespace-nowrap text-muted-foreground tabular-nums">
                {(h + 11) % 12 + 1} {h < 12 ? 'AM' : 'PM'}
              </span>
            </div>
          ))}
        </div>
        {DAYS.map((d, day) => (
          <div key={d} className={cn('relative flex flex-col border-t-(length:--border-width) border-l-(length:--border-width) border-border', placed[day].some(p => p.e.pop !== undefined) ? 'z-1 overflow-y-clip' : 'overflow-hidden')}>
            {HOURS.map(h => <div key={h} className="flex-1 border-t-(length:--border-width) border-border first:border-t-0" />)}
            {placed[day].map(({ e, style }) => e.pop !== undefined && <Landing key={`${e.key}-land`} e={e} style={style} />)}
            {placed[day].map(({ e, i, run, conflict, style }) => {
              const look = cn(
                '@container absolute flex flex-col overflow-hidden rounded-[6px] px-[8px] py-[4px] text-left transition-[background-color,color,filter,translate,scale] ease-sheet',
                e.pop !== undefined ? 'anim-land' : 'anim-swap',
                e.tone,
                e.preview && !conflict && 'z-1',
                i > 0 && (e.preview ? 'ring-2 ring-background' : '[--over:2px]'),
              )
              const body = (
                <>
                  {/* Lines keep their height and the card clips what doesn't fit: a 50-minute card shows two. */}
                  <span className="event-code shrink-0 truncate">
                    {e.code}<span className={cn(conflict && '@max-[9rem]:hidden')}> {e.section}</span>
                  </span>
                  {/* The picker's Conflict tag sits under the code, at the card's start, so it shows even when a later card covers the rest. */}
                  {conflict && (
                    <Badge variant="destructive" className="shrink-0 bg-background py-0 text-[12px] leading-4">
                      <Icon name="warning" /><span className="@max-[7.5rem]:sr-only">Conflict</span>
                    </Badge>
                  )}
                  {/* A short conflicting card has room for the code and the tag only; its time is in the conflict card. */}
                  {!(conflict && e.end - e.start < 60) && <span className="event-meta shrink-0 truncate"><span className="@max-[172px]:hidden">{e.type} · </span>{span(e.start, e.end)}</span>}
                </>
              )
              // A class is a button that changes its section; not while a course is being added, and not a preview.
              // (Always a button, so it isn't remounted, and re-faded, when an add starts or ends.)
              const live = !adding && !e.preview
              if (!conflict) return (
                <button key={e.key} style={style} tabIndex={live ? 0 : -1} aria-disabled={!live || undefined} aria-label={`${e.code} ${e.type} ${e.section}, ${WEEKDAYS[day]} ${span(e.start, e.end)}`} onClick={() => live && edit(e.course, e.type)} className={cn(look, 'focus-ring', live ? 'interactive cursor-pointer hover:brightness-95' : 'cursor-default')}>{body}</button>
              )
              // A conflicting block opens a card naming both sides, with a way to change each.
              return (
                <Popover key={e.key} open={card === e.key} onOpenChange={o => setCard(o ? e.key : null)}>
                  <PopoverTrigger render={<button style={style} aria-label={`Conflict, ${WEEKDAYS[day]}: ${run.map(x => `${x.code} ${x.type} ${x.section}`).join('; ')}`} className={cn(look, 'interactive focus-ring cursor-pointer hover:brightness-95')} />}>{body}</PopoverTrigger>
                  <PopoverContent side="bottom" align="start" sideOffset={6} className="flex w-84 flex-col gap-3 rounded-xl! border-transparent! p-3! shadow-ui-lg">
                    <ConflictCard day={day} run={run} fits={fits} adding={adding} change={(c, t) => { setCard(null); change(c, t) }} />
                  </PopoverContent>
                </Popover>
              )
            })}
          </div>
        ))}
      </div>
    </main>
  )
}

/* ---------- Phone: the calendar full screen, the course flow in a sheet over it, small trays for choices ---------- */

/** A Family-style tray: floats just inside the screen's edges, rises from below, dismissed by tapping outside. */
function PhoneTray({ open, onOpenChange, label, scrim = true, children }: {
  open: boolean; onOpenChange: (o: boolean) => void; label: string; scrim?: boolean; children: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className={cn('anim-fade fixed inset-0 z-50', scrim && 'bg-foreground/30')} />
        <Dialog.Popup
          aria-label={label}
          className={cn('anim-tray fixed inset-x-[1rem] bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex flex-col gap-3 rounded-tray bg-card p-[1.5rem] text-card-foreground outline-none', !scrim && 'shadow-ui-lg')}
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}


/**
 * The phone calendar: the whole week, 8 AM – 8 PM, full screen, scrolling; the course tray comes up over it. Swipe sideways
 * for another week (the classes stay put, they're the same every week; the dates move). Tap a class to open its course,
 * tap a conflict to see both sides and change one.
 */
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize)
/** The phone's hours: 7 AM on top, so mornings don't start against the edge, and on to 10 PM for evening classes. */
const ROWS = [DAY[0] / 60 - 1, ...HOURS, DAY[1] / 60, DAY[1] / 60 + 1]

function PhoneCalendar({ term, setTerm, week, setWeek, events, change, fits, edit, adding, openSearch, searching, trayOpen, search, list }: {
  term: string; setTerm: (t: string) => void; week: number; setWeek: (w: number) => void; events: Block[]; change: (course: string, type: string) => void
  fits: (course: string, type: string) => boolean; edit: (course: string, type: string) => void; adding: boolean
  openSearch: () => void; searching: boolean; trayOpen: boolean; search: ReactNode; list: ReactNode
}) {
  const [weeksOpen, setWeeksOpen] = useState(false)
  const [card, setCard] = useState<{ day: number; run: Block[] } | null>(null)
  const [cardOpen, setCardOpen] = useState(false)
  const [dx, setDx] = useState(0)
  const swipe = useRef<{ x: number; y: number; t: number; on: boolean } | null>(null)
  const swiped = useRef(false)
  const scroller = useRef<HTMLDivElement>(null)
  const monday = mondayOf(term, week)
  const today = new Date().toDateString()
  const last = TERMS[term][1] - 1
  const placed = place(events, 1.5)
  const spot = cardOpen && card ? card.run.map(x => x.key) : null // the conflict being looked at; everything else dims
  const previews = events.filter(e => e.preview || e.pop !== undefined) // being chosen, or just added (so the pop is seen)

  // A section being previewed scrolls into the part of the calendar the sheet leaves showing.
  useEffect(() => {
    const el = scroller.current
    if (!el || !previews.length) return
    const box = el.getBoundingClientRect()
    // Where the tray will rest (not where its rise has got to): it sits at the bottom, as tall as it is.
    const tray = document.querySelector<HTMLElement>('section[aria-label="Courses"]')
    const shown = Math.min(box.bottom, tray ? innerHeight - parseFloat(getComputedStyle(tray).bottom) - (+(tray.dataset.rest ?? 0) || tray.offsetHeight) : box.bottom) - box.top
    const px = (m: number) => ((m - DAY[0]) / 60 + 1) * 5 * rem()
    let these = previews
    // Too tall to show at once: the step just chosen (the last type there is) is the one to see.
    if (px(Math.max(...these.map(e => e.end))) - px(Math.min(...these.map(e => e.start))) > shown - 2 * rem()) {
      const t = steps(these[0].course).filter(s => these.some(e => e.type === s)).at(-1)
      these = these.filter(e => e.type === t)
    }
    const start = Math.min(...these.map(e => e.start)), end = Math.max(...these.map(e => e.end))
    if (px(start) < el.scrollTop || px(end) > el.scrollTop + shown) el.scrollTo({ top: px(start) - 2 * rem(), behavior: 'smooth' })
  }, [previews.map(e => e.key + (e.preview ? 'p' : 'c')).join()]) // eslint-disable-line react-hooks/exhaustive-deps

  // A code too wide for its card ("AHVS 295A", "MECH 446") steps down a size rather than lose its end.
  useLayoutEffect(() => {
    const ctx = document.createElement('canvas').getContext('2d')!
    scroller.current?.querySelectorAll<HTMLElement>('[data-code]').forEach(s => {
      s.classList.remove('text-[0.6875rem]!')
      ctx.font = getComputedStyle(s).font
      ctx.letterSpacing = getComputedStyle(s).letterSpacing
      if (ctx.measureText(s.textContent!).width > s.getBoundingClientRect().width) s.classList.add('text-[0.6875rem]!') // the span stretches to the card's inner width
    })
  })

  return (
    <main className="absolute inset-0 flex flex-col pt-[env(safe-area-inset-top)]">
      {/* The week as the title, its dates beside it; search is a round button. In search the title folds away and the field takes its place. */}
      <div className={cn('grid shrink-0 ease-sheet transition-[grid-template-rows,opacity]', searching ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]')}>
        <div className="overflow-hidden">
          <header className="flex h-[3.5rem] items-center justify-between gap-3 px-5">
            <button onClick={() => setWeeksOpen(true)} className="interactive focus-ring -mx-1.5 flex min-w-0 items-baseline gap-2 rounded-lg px-1.5 py-1">
              <span key={`${term}-${week}`} className="anim-swap text-[1.125rem] leading-6 font-strong">Week {week + 1}</span>
              <span className="flex items-center gap-1 text-base whitespace-nowrap text-muted-foreground">
                {term}<Icon name="chevron-down" className="size-3.5" />
              </span>
            </button>
            <button aria-label="Find a course" onClick={openSearch} className="interactive focus-ring -mr-[0.5rem] flex size-[2.5rem] shrink-0 items-center justify-center rounded-pill">
              <Icon name="search" className="size-[1.5rem]" />
            </button>
          </header>
        </div>
      </div>
      {/* The field stays mounted (folded shut) so the button can focus it in the same tap, which is what brings up the iOS keyboard. */}
      <div className={cn('grid shrink-0 ease-sheet transition-[grid-template-rows,opacity]', searching ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0')}>
        <div className="overflow-hidden" onScroll={e => { e.currentTarget.scrollTop = 0 }}>{search}</div>
      </div>
      <PhoneTray open={weeksOpen} onOpenChange={setWeeksOpen} label="Weeks">
        <div className="mb-[0.375rem] flex items-center justify-between">
          <p className="text-[1.125rem] leading-6 font-strong">Weeks</p>
          <RoundButton icon="x" label="Close" onClick={() => setWeeksOpen(false)} />
        </div>
        {/* The term, then its weeks: one place for both. */}
        <div role="radiogroup" aria-label="Term" className="flex gap-0.5 rounded-pill bg-muted p-[3px]">
          {Object.keys(TERMS).map(t => (
            <button
              key={t}
              role="radio"
              aria-checked={t === term}
              onClick={() => setTerm(t)}
              className={cn(
                'interactive focus-ring h-8 flex-auto rounded-pill text-base font-medium whitespace-nowrap text-muted-foreground',
                t === term && 'bg-background font-strong text-foreground shadow-ui-sm',
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: TERMS[term][1] }, (_, w) => {
            const mon = mondayOf(term, w)
            return (
              <button
                key={`${term}-${w}`}
                onClick={() => { setWeek(w); setWeeksOpen(false) }}
                aria-current={w === week || undefined}
                className={cn('interactive focus-ring flex h-14 flex-col items-center justify-center rounded-lg bg-muted', w === week && 'bg-primary text-primary-foreground')}
              >
                <span className="text-base leading-5 font-strong tabular-nums">{w + 1}</span>
                <span className={cn('text-axis leading-4 text-muted-foreground', w === week && 'text-primary-foreground/70')}>{month(mon)} {mon.getDate()}</span>
              </button>
            )
          })}
        </div>
      </PhoneTray>
      <div className="relative min-h-0 flex-1">
      <div
        className={cn('absolute inset-0 flex touch-pan-y flex-col select-none ease-sheet transition-[opacity,translate]', searching && 'pointer-events-none translate-y-4 opacity-0')}
        onPointerDown={e => { swipe.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, on: false }; swiped.current = false }}
        onPointerMove={e => {
          const s = swipe.current
          if (!s) return
          const x = e.clientX - s.x
          if (!s.on) {
            if (Math.abs(x) < 8) return
            if (Math.abs(e.clientY - s.y) > Math.abs(x)) { swipe.current = null; return }
            s.on = swiped.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
          }
          // Past the term's first or last week the dates only give a little.
          setDx((x > 0 && week === 0) || (x < 0 && week === last) ? x * 0.2 : x)
        }}
        onPointerUp={e => {
          const s = swipe.current
          swipe.current = null
          if (!s?.on) return
          const x = e.clientX - s.x
          const v = x / Math.max(1, e.timeStamp - s.t)
          setDx(0)
          if ((x < -56 || v < -0.4) && week < last) setWeek(week + 1)
          else if ((x > 56 || v > 0.4) && week > 0) setWeek(week - 1)
        }}
        onPointerCancel={() => { swipe.current = null; setDx(0) }}
      >
        <div className="grid shrink-0 grid-cols-[3rem_repeat(5,minmax(0,1fr))] border-b-(length:--border-width) border-border/70">
          <div />
          {DAYS.map((d, i) => {
            const date = addDays(monday, i)
            const now = date.toDateString() === today
            return (
              <div key={d} className="flex h-11 items-center overflow-hidden pl-[7.5px]">
                <span
                  key={`${term}-${week}`}
                  style={{ translate: `${dx}px 0`, opacity: 1 - Math.min(0.6, Math.abs(dx) / 200) }}
                  className={cn('anim-swap flex items-center gap-1 text-axis whitespace-nowrap', !dx && 'transition-[translate,opacity] ease-sheet')}
                >
                  <span className={now ? 'font-medium' : 'text-muted-foreground'}>{d.slice(0, 3)}</span>
                  <span className="font-strong tabular-nums">{date.getDate()}</span>
                </span>
              </div>
            )
          })}
        </div>
        {/* A fixed 5rem an hour, scrolling. */}
        <div ref={scroller} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
          <div style={{ height: `${ROWS.length * 5}rem` }} className="relative grid grid-cols-[3rem_repeat(5,minmax(0,1fr))]">
            {/* Hour lines run under the times too, like a ruled page; each time hangs just below its line. */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-[0.5rem] flex flex-col">
              {/* 7 AM's line is the day row's own border, so the top rests right on it. */}
              {ROWS.map(h => <div key={h} className="flex-1 border-t-(length:--border-width) border-border/60 first:border-t-0" />)}
            </div>
            <div className="flex flex-col">
              {ROWS.map(h => (
                <div key={h} className="relative flex-1">
                  <span className="absolute top-1 left-[0.5rem] text-axis leading-4 font-medium whitespace-nowrap text-muted-foreground/80 tabular-nums">{(h + 11) % 12 + 1} {h < 12 ? 'AM' : 'PM'}</span>
                </div>
              ))}
            </div>
            {DAYS.map((d, day) => (
              <div key={d} className={cn('relative border-l-(length:--border-width) border-border/50', placed[day].some(p => p.e.pop !== undefined) && 'z-1')}>
                {/* Classes are placed on 8 AM – 8 PM; the 7 AM hour sits above, 8 – 10 PM below. */}
                <div className="absolute inset-x-0 top-[5rem] bottom-[10rem]">
                {placed[day].map(({ e, conflict, style }) => e.pop !== undefined && !conflict && (
                  <Landing key={`${e.key}-land`} small e={e} style={{ ...style, top: `calc(${style.top} + 1.5px)`, height: `calc(${style.height} - 3px)` }} />
                ))}
                {placed[day].map(({ e, i, run, conflict, style }) => {
                  // A conflict is one card: both codes on it and a red mark on its corner. Its later meetings draw nothing.
                  if (conflict && i > 0) return null
                  const box = conflict
                    ? { ...style, left: style.right, top: `calc(${at(Math.min(...run.map(x => x.start)))} + 1.5px)`, height: `calc(${at(DAY[0] + Math.max(...run.map(x => x.end)) - Math.min(...run.map(x => x.start)))} - 3px)` }
                    : { ...style, top: `calc(${style.top} + 1.5px)`, height: `calc(${style.height} - 3px)` }
                  const preview = conflict ? run.some(x => x.preview) : e.preview
                  return (
                    <button
                      key={e.key}
                      style={box}
                      tabIndex={conflict || (!adding && !e.preview) ? 0 : -1}
                      aria-label={conflict
                        ? `Conflict, ${WEEKDAYS[day]}: ${run.map(x => `${x.code} ${x.type} ${x.section}, ${span(x.start, x.end)}`).join('; ')}`
                        : `${e.code} ${e.type} ${e.section}, ${WEEKDAYS[day]} ${span(e.start, e.end)}`}
                      onClick={() => {
                        if (swiped.current) return
                        if (conflict) { setCard({ day, run }); setCardOpen(true) }
                        else if (!adding && !e.preview) edit(e.course, e.type)
                      }}
                      className={cn(
                        // Two lines on purpose: the course code whole, then its section. A preview is dashed.
                        'absolute flex flex-col rounded-[6px] px-[4px] py-[4px] text-left',
                        e.pop !== undefined && !conflict ? 'anim-land' : 'anim-swap',
                        'interactive transition-[opacity,scale,box-shadow,background-color,color] ease-sheet',
                        conflict ? 'bg-conflict text-white' : cn('overflow-hidden', e.tone),
                        preview && 'z-1',
                        conflict && preview && 'bg-dashed',
                        spot && (spot.includes(e.key) ? 'z-10 scale-103 shadow-ui-lg' : 'opacity-35'),
                      )}
                    >
                      {conflict ? (
                        <>
                          <span className="flex min-w-0 flex-col overflow-hidden">
                            {new Set(run.map(x => x.code)).size === 1 // a course's own sections meeting at once: name it once, then the sections
                              ? <><span data-code className="event-code truncate text-[12px] tracking-[-0.01em]">{run[0].code}</span><span className="event-meta truncate">{run.map(x => x.section).join(' · ')}</span></>
                              : run.map(x => <span key={x.key} data-code className="event-code truncate text-[12px] tracking-[-0.01em]">{x.code}</span>)}
                          </span>
                          <span aria-hidden className="absolute -top-[0.6875rem] -right-1 flex size-4.5 items-center justify-center rounded-pill bg-background text-[0.6875rem] font-bold text-conflict shadow-ui-sm">!</span>
                        </>
                      ) : (
                        <>
                          <span data-code className="event-code truncate text-[12px] tracking-[-0.01em]">{e.code}</span>
                          <span className="event-meta truncate">{e.section}</span>
                        </>
                      )}
                    </button>
                  )
                })}
                </div>
              </div>
            ))}
          </div>
          {/* Room under the hours so the evening can scroll up past the course tray. */}
          <div aria-hidden style={{ height: trayOpen ? '62dvh' : 'calc(1rem + env(safe-area-inset-bottom))' }} />
        </div>
      </div>
      {/* The search page: the course list, under the field. */}
      <div
        aria-hidden={!searching}
        className={cn('absolute inset-0 flex flex-col bg-background ease-sheet transition-[opacity,translate,visibility]', !searching && 'invisible translate-y-4 opacity-0')}
      >
        {list}
      </div>
      </div>
      {/* No scrim: the calendar's own spotlight dims everything but the conflict. */}
      <PhoneTray open={cardOpen} onOpenChange={setCardOpen} label="Conflict" scrim={false}>
        {card && <ConflictCard day={card.day} run={card.run} fits={fits} adding={adding} onClose={() => setCardOpen(false)} change={(c, t) => { setCardOpen(false); change(c, t) }} />}
      </PhoneTray>
    </main>
  )
}
