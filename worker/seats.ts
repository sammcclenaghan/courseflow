// A course's live seat counts, asked of Banner the way its own class search
// does. Anything that isn't certainly right throws: the caller answers
// "unknown", because a wrong number is worse than none.

const BANNER = "https://banner.uvic.ca/StudentRegistrationSsb/ssb";

/** GET /api/seats/<term>/<course>, when Banner answered. */
export type CourseSeats = {
  /** When Banner was asked, as an ISO time: the numbers are this old. */
  fetchedAt: string;
  /** Every section of the course, by CRN. */
  sections: Record<string, SectionSeats>;
  /** Over a minute old, given at once while newer numbers are fetched: ask again shortly for those. */
  stale?: true;
};

export type SectionSeats = {
  /** Seats a student could still take: never negative, and for a
   * cross-listed section no more than the shared room has left. */
  seats: number;
  capacity: number;
  /** Students waiting. Above zero, any open seats are already theirs. */
  waitlist: number;
  /** 0 when the section has no waitlist. */
  waitlistCapacity: number;
};

type Row = {
  term: unknown;
  subjectCourse: unknown;
  courseReferenceNumber: unknown;
  maximumEnrollment: unknown;
  seatsAvailable: unknown;
  waitCount: unknown;
  waitCapacity: unknown;
  crossListAvailable: unknown;
};

/** "202609": a year, then 01, 05 or 09 for spring, summer or fall. */
export const isTerm = (term: string) => /^20\d\d0[159]$/.test(term);

/** "CSC225", "ED-D101", "SOCI100A": as catalog/codes.ts stores them. */
export const isCourse = (course: string) =>
  /^[A-Z][A-Z-]{1,5}\d{3}[A-Z]?$/.test(course);

export async function fetchSeats(
  term: string,
  course: string,
): Promise<CourseSeats> {
  const fetchedAt = new Date().toISOString();
  // Banner only searches inside a session that has chosen a term; without one
  // it answers "no sections" rather than an error. The session remembers its
  // last search, so each lookup gets its own.
  const session = await request(`${BANNER}/term/search?mode=search`, {
    method: "POST",
    body: new URLSearchParams({ term }),
  });
  const Cookie = session.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

  const [, subject, number] = course.match(/^(\D+)(.+)$/) ?? [];
  const query = new URLSearchParams({
    txt_term: term,
    txt_subject: subject,
    txt_courseNumber: number,
    pageOffset: "0",
    pageMaxSize: "500",
  });
  const search = await request(
    `${BANNER}/searchResults/searchResults?${query}`,
    { headers: { Cookie } },
  );
  const { totalCount, data }: { totalCount: unknown; data: Row[] | null } =
    await search.json();

  // No sections is what a lost session looks like too, so it proves nothing.
  if (!data?.length || data.length !== totalCount)
    throw new Error(`${data?.length} of ${totalCount} sections`);

  const sections: Record<string, SectionSeats> = {};
  for (const row of data) {
    if (row.term !== term || row.subjectCourse !== course)
      throw new Error(
        `asked for ${term} ${course}, got ${row.term} ${row.subjectCourse}`,
      );
    const crn = row.courseReferenceNumber;
    if (typeof crn !== "string" || !/^\d{5}$/.test(crn))
      throw new Error(`CRN ${crn}`);
    // Sections cross-listed into one room share its seats.
    const shared = row.crossListAvailable ?? row.seatsAvailable;
    sections[crn] = {
      seats: Math.max(0, Math.min(count(row.seatsAvailable), count(shared))),
      capacity: count(row.maximumEnrollment),
      waitlist: count(row.waitCount),
      waitlistCapacity: count(row.waitCapacity),
    };
  }
  return { fetchedAt, sections };
}

function count(value: unknown): number {
  if (!Number.isInteger(value)) throw new Error(`count ${value}`);
  return value as number;
}

async function request(url: string, init: RequestInit) {
  // A worker waiting on Banner holds a student's picker open.
  const signal = AbortSignal.timeout(8_000);
  const response = await fetch(url, { ...init, signal });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response;
}
