/** Synthetic fixtures shared by unit tests. Never imported by app code. */

import type {
  DraftAuthorization,
  Evidence,
  LineEvidence,
} from "@/domain/entities/authorization";
import type { CheckRowResult, CheckRun } from "@/domain/entities/check";
import type { SessionRecord } from "@/domain/entities/session";

export function evidence<T>(value: T | null, flagged = false): Evidence<T> {
  return {
    value,
    quote: value === null ? null : "a quote",
    verified: !flagged,
    flagged,
  };
}

export function makeLine(overrides: Partial<LineEvidence> = {}): LineEvidence {
  return {
    cpt_code: evidence("97153"),
    units_approved: evidence(40),
    period: evidence("per_week"),
    ...overrides,
  };
}

export function makeDraft(overrides: Partial<DraftAuthorization> = {}): DraftAuthorization {
  return {
    id: "draft-1",
    status: "draft",
    supersedes_id: null,
    patient_ref: evidence("PT-1001"),
    payer: evidence("Sunrise Health"),
    auth_number: evidence("AU-2026-441707"),
    start_date: evidence("2026-09-01"),
    end_date: evidence("2027-02-28"),
    lines: [makeLine()],
    ...overrides,
  };
}

export function makeRow(overrides: Partial<CheckRowResult> = {}): CheckRowResult {
  return {
    row_number: 0,
    patient_ref: "PT-1001",
    payer: "Sunrise Health",
    cpt_code: "97153",
    date: "2026-11-10",
    minutes: 60,
    units: 4,
    result: "PASS",
    rules: [],
    reasons: [],
    ...overrides,
  };
}

export function makeRun(results: CheckRowResult[]): CheckRun {
  return { id: "run-1", results };
}

export function makeSession(overrides: Partial<SessionRecord> = {}): SessionRecord {
  return {
    patientRef: "PT-1001",
    payer: "Sunrise Health",
    cptCode: "97153",
    date: "2026-11-09",
    minutes: 480,
    providerRole: "RBT",
    supervisorRef: "SUP-1",
    noteSigned: true,
    ...overrides,
  };
}
