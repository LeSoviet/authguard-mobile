/** Local records: one saved therapy session and one planned session. */

export interface SessionRecord {
  patientRef: string;
  payer: string;
  cptCode: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  minutes: number;
  providerRole: string;
  /** Empty string is allowed by the API parser; R5 then blocks 97153. */
  supervisorRef: string;
  noteSigned: boolean;
}

export interface PlannedSession {
  patientRef: string;
  date: string;
  minutes: number;
}
