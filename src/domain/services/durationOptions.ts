import type { CheckRowResult } from "@/domain/entities/check";

/** Durations the therapist can book; one check request per option. */
export const DURATION_OPTIONS = [60, 90, 120, 150] as const;

export type DurationOption = (typeof DURATION_OPTIONS)[number];

export interface DurationEvaluation {
  minutes: DurationOption;
  row: CheckRowResult;
}

/** Any outcome the API did not mark BLOCK may be run; WARN still fits. */
export function isAllowed(row: CheckRowResult): boolean {
  return row.result !== "BLOCK";
}

/** Longest duration that fits, or null when nothing fits. */
export function longestAllowed(evaluations: DurationEvaluation[]): DurationOption | null {
  let best: DurationOption | null = null;
  for (const evaluation of evaluations) {
    if (isAllowed(evaluation.row) && (best === null || evaluation.minutes > best)) {
      best = evaluation.minutes;
    }
  }
  return best;
}

/**
 * "Find another day" is offered only when the approved time for this period is
 * used up; other blocks are not solved by moving the session.
 */
export function needsAnotherDay(row: CheckRowResult): boolean {
  return row.rules.includes("R3");
}
