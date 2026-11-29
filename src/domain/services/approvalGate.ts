import type { DraftAuthorization } from "@/domain/entities/authorization";

/** Field paths the API also lists in a 422 `incomplete_authorization` detail. */
export const REQUIRED_FIELD_PATHS = [
  "patient_ref",
  "payer",
  "auth_number",
  "start_date",
  "end_date",
] as const;

export interface ApprovalGate {
  /** Paths whose value is null; the API cannot approve the draft. */
  missing: string[];
  /** Flagged paths the person has not confirmed yet; the API will not catch these. */
  unconfirmed: string[];
  canApprove: boolean;
}

/**
 * Decide whether the app may call `POST /approve`.
 *
 * The approve endpoint validates missing values only, so unconfirmed flags are
 * the client's responsibility: a flagged field cannot be approved unreviewed.
 */
export function approvalGate(draft: DraftAuthorization): ApprovalGate {
  const missing: string[] = [];
  const unconfirmed: string[] = [];

  for (const path of REQUIRED_FIELD_PATHS) {
    const field = draft[path];
    if (field.value === null) {
      missing.push(path);
    } else if (field.flagged) {
      unconfirmed.push(path);
    }
  }

  if (draft.lines.length === 0) {
    missing.push("lines");
  }

  draft.lines.forEach((line, index) => {
    const linePaths = [
      ["cpt_code", line.cpt_code],
      ["units_approved", line.units_approved],
      ["period", line.period],
    ] as const;
    for (const [key, field] of linePaths) {
      const path = `lines[${index}].${key}`;
      if (field.value === null) {
        missing.push(path);
      } else if (field.flagged) {
        unconfirmed.push(path);
      }
    }
  });

  return { missing, unconfirmed, canApprove: missing.length === 0 && unconfirmed.length === 0 };
}

/** Paths that block approval, missing first, for a single readable sentence. */
export function blockingPaths(gate: ApprovalGate): string[] {
  return [...gate.missing, ...gate.unconfirmed];
}
