import {
  DURATION_OPTIONS,
  isAllowed,
  longestAllowed,
  needsAnotherDay,
  type DurationEvaluation,
} from "@/domain/services/durationOptions";
import { makeRow } from "@/testing/fixtures";

function evaluation(minutes: number, result: "PASS" | "WARN" | "BLOCK"): DurationEvaluation {
  return {
    minutes: minutes as DurationEvaluation["minutes"],
    row: makeRow({ minutes, result }),
  };
}

describe("durationOptions", () => {
  it("offers exactly the four demo durations", () => {
    expect(DURATION_OPTIONS).toEqual([60, 90, 120, 150]);
  });

  it("highlights the longest duration that is not blocked", () => {
    const evaluations = [
      evaluation(60, "PASS"),
      evaluation(90, "PASS"),
      evaluation(120, "WARN"),
      evaluation(150, "BLOCK"),
    ];

    expect(longestAllowed(evaluations)).toBe(120);
  });

  it("returns null when every option is blocked", () => {
    const evaluations = DURATION_OPTIONS.map((minutes) => evaluation(minutes, "BLOCK"));

    expect(longestAllowed(evaluations)).toBeNull();
  });

  it("treats a warning as allowed but a block as not", () => {
    expect(isAllowed(makeRow({ result: "WARN" }))).toBe(true);
    expect(isAllowed(makeRow({ result: "PASS" }))).toBe(true);
    expect(isAllowed(makeRow({ result: "BLOCK" }))).toBe(false);
  });

  it("offers another day only when R3 is among the reasons", () => {
    expect(needsAnotherDay(makeRow({ result: "BLOCK", rules: ["R3"] }))).toBe(true);
    expect(needsAnotherDay(makeRow({ result: "BLOCK", rules: ["R1"] }))).toBe(false);
    expect(needsAnotherDay(makeRow({ result: "PASS", rules: [] }))).toBe(false);
  });
});
