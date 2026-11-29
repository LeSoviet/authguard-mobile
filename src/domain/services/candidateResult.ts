import type { CheckRowResult, CheckRun } from "@/domain/entities/check";

export type CandidateLookup =
  | { ok: true; row: CheckRowResult }
  | { ok: false; reason: "row_not_found" | "duplicate_row" };

/**
 * Find the candidate row inside a run without recomputing anything.
 *
 * The API numbers data rows from 0 and returns one result per sent row; a
 * duplicated or missing row number means the response cannot be trusted.
 */
export function candidateResult(run: CheckRun, rowNumber: number): CandidateLookup {
  const matches = run.results.filter((row) => row.row_number === rowNumber);
  if (matches.length === 0) {
    return { ok: false, reason: "row_not_found" };
  }
  if (matches.length > 1) {
    return { ok: false, reason: "duplicate_row" };
  }
  const row = matches[0];
  if (row === undefined) {
    return { ok: false, reason: "row_not_found" };
  }
  return { ok: true, row };
}
