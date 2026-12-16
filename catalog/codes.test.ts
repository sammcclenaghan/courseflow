import { describe, expect, it } from "vitest";
import { displayCode, subject } from "./codes.ts";

describe("codes", () => {
  it("splits a code into its subject and number", () => {
    expect(subject("CSC225")).toBe("CSC");
    expect(subject("ED-D101")).toBe("ED-D");
    expect(displayCode("PSYC100A")).toBe("PSYC 100A");
    expect(displayCode("ED-D561A")).toBe("ED-D 561A");
  });
});
