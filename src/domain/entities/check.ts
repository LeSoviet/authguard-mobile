/** Check results exactly as `POST /api/checks` returns them. */

export type CheckOutcome = "PASS" | "WARN" | "BLOCK";

export type RuleId = "R0" | "R1" | "R2" | "R3" | "R4" | "R5" | "R6" | "R7" | "R8";

export interface RuleReason {
  rule: RuleId;
  message: string;
}

export interface CheckRowResult {
  row_number: number;
  patient_ref: string;
  payer: string;
  cpt_code: string;
  date: string;
  minutes: number;
  units: number;
  result: CheckOutcome;
  rules: RuleId[];
  reasons: RuleReason[];
}

export interface CheckRun {
  id: string;
  results: CheckRowResult[];
}
