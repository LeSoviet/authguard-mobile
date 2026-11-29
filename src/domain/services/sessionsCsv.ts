import type { SessionRecord } from "@/domain/entities/session";

/** Exact header `POST /api/checks` expects; the API rejects anything else. */
export const CSV_HEADER =
  "patient_ref,payer,cpt_code,date,minutes,provider_role,supervisor_ref,note_signed";

/** The API parser refuses bodies above this size. */
export const CSV_MAX_CHARS = 200_000;

export type SessionCsvErrorCode = "candidate_not_latest" | "too_large";

export class SessionCsvError extends Error {
  readonly code: SessionCsvErrorCode;

  constructor(code: SessionCsvErrorCode) {
    super(code);
    this.name = "SessionCsvError";
    this.code = code;
  }
}

/**
 * Escape one CSV field (RFC 4180): wrap in quotes when it holds a comma, a quote
 * or a line break, and double any inner quote.
 */
export function csvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function toRow(record: SessionRecord): string {
  return [
    csvField(record.patientRef),
    csvField(record.payer),
    csvField(record.cptCode),
    record.date,
    String(record.minutes),
    csvField(record.providerRole),
    csvField(record.supervisorRef),
    record.noteSigned ? "true" : "false",
  ].join(",");
}

/**
 * Build the self-contained history for one check request.
 *
 * Rows are sorted ascending by date and the candidate is the last row: the API
 * evaluates in chronological order but zips its results back onto CSV order, so
 * an unsorted body would attach results to the wrong rows. A saved session dated
 * after the candidate cannot be sent safely, so that case fails closed instead of
 * silently dropping history.
 */
export function buildSessionsCsv(history: SessionRecord[], candidate: SessionRecord): string {
  const rows = history.map((record) => ({ record, isCandidate: false }));
  rows.push({ record: candidate, isCandidate: true });
  rows.sort((left, right) => {
    if (left.record.date === right.record.date) {
      return 0;
    }
    return left.record.date < right.record.date ? -1 : 1;
  });
  const last = rows[rows.length - 1];
  if (last === undefined || !last.isCandidate) {
    throw new SessionCsvError("candidate_not_latest");
  }
  const csv = [CSV_HEADER, ...rows.map(({ record }) => toRow(record))].join("\r\n");
  if (csv.length > CSV_MAX_CHARS) {
    throw new SessionCsvError("too_large");
  }
  return csv;
}

/**
 * Row number the candidate occupies in the body built above. The API numbers data
 * rows from 1 (the header is not counted).
 */
export function candidateRowNumber(history: SessionRecord[]): number {
  return history.length + 1;
}
