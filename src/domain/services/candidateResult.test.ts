import { candidateResult } from "@/domain/services/candidateResult";
import { makeRow, makeRun } from "@/testing/fixtures";

describe("candidateResult", () => {
  it("finds the candidate by row number", () => {
    const run = makeRun([
      makeRow({ row_number: 0, result: "PASS" }),
      makeRow({ row_number: 1, result: "BLOCK", rules: ["R3"] }),
    ]);

    const found = candidateResult(run, 1);

    expect(found.ok).toBe(true);
    if (found.ok) {
      expect(found.row.result).toBe("BLOCK");
      expect(found.row.units).toBe(4);
    }
  });

  it("reports a row number the response does not contain", () => {
    const found = candidateResult(makeRun([makeRow({ row_number: 0 })]), 2);

    expect(found).toEqual({ ok: false, reason: "row_not_found" });
  });

  it("reports a duplicated row number as untrustworthy", () => {
    const run = makeRun([
      makeRow({ row_number: 1 }),
      makeRow({ row_number: 1 }),
    ]);

    expect(candidateResult(run, 1)).toEqual({ ok: false, reason: "duplicate_row" });
  });
});
