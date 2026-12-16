// Course codes are stored as UVic's systems write them, "CSC225" or "ED-D101",
// and shown with a space, "CSC 225", the way students say them.

/** "ED-D101" → "ED-D", the subject a course's details are filed under. */
export function subject(code: string): string {
  return code.replace(/\d.*$/, "");
}

/** "CSC225" → "CSC 225". */
export function displayCode(code: string): string {
  return `${subject(code)} ${code.slice(subject(code).length)}`;
}
