// Where the sidebar's flow is.
import type { Entry } from "./schedule.ts";

export type View =
  | { page: "list" }
  | { page: "course"; code: string }
  /** The term's CRNs, to copy into UVic's registration. */
  | { page: "register" }
  // Choosing a section of `type` into `entry`, which isn't on the schedule until it's complete.
  // editing: changing one section of a course that's on the schedule. from: the term a course is being moved out of.
  | {
      page: "pick";
      code: string;
      type: string;
      entry: Entry;
      editing: boolean;
      from?: string;
    };
export type Open = Exclude<View, { page: "list" | "register" }>;
