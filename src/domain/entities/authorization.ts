/** Prior-authorization draft shapes: a mirror of the API contract, nothing more. */

export type AuthorizationStatus = "draft" | "approved" | "superseded";

export type AuthorizationPeriod = "per_auth" | "per_week";

/**
 * A value as the API reported it, with the quote it came from.
 * `flagged` means the API could not verify the quote; a human must confirm it.
 */
export interface Evidence<T> {
  value: T | null;
  quote: string | null;
  verified: boolean;
  flagged: boolean;
}

export interface LineEvidence {
  cpt_code: Evidence<string>;
  units_approved: Evidence<number>;
  /** Raw string; the API constrains it to `AuthorizationPeriod`. */
  period: Evidence<string>;
}

export interface DraftAuthorization {
  id: string;
  status: AuthorizationStatus;
  supersedes_id: string | null;
  patient_ref: Evidence<string>;
  payer: Evidence<string>;
  auth_number: Evidence<string>;
  /** ISO date (YYYY-MM-DD) or null when the letter did not state it. */
  start_date: Evidence<string>;
  /** ISO date (YYYY-MM-DD) or null when the letter did not state it. */
  end_date: Evidence<string>;
  lines: LineEvidence[];
}

export function asPeriod(value: string | null): AuthorizationPeriod | null {
  return value === "per_auth" || value === "per_week" ? value : null;
}
