import {
  AuthGuardApiError,
  failure,
} from "@/application/ports/errors";
import type { SampleLetter } from "@/application/ports/gateway";
import type {
  DraftAuthorization,
  Evidence,
  LineEvidence,
} from "@/domain/entities/authorization";
import type { CheckOutcome, CheckRowResult, CheckRun, RuleId, RuleReason } from "@/domain/entities/check";
import type { Plan, WorkspaceInfo } from "@/domain/entities/workspace";
import type { JsonObject } from "@/infrastructure/api/httpClient";

/**
 * Response validation. A shape the app does not understand is a failure, never a
 * partially rendered result: the app must not infer what the API meant.
 */

function malformed(what: string): AuthGuardApiError {
  return new AuthGuardApiError(
    failure("malformed_response", `The API returned an unexpected ${what}.`),
  );
}

function asObject(value: unknown): JsonObject | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

function parseEvidence<T>(
  value: unknown,
  readValue: (raw: unknown) => T | null,
  what: string,
): Evidence<T> {
  const field = asObject(value);
  if (field === null) {
    throw malformed(what);
  }
  if (field.flagged !== undefined && typeof field.flagged !== "boolean") {
    throw malformed(what);
  }
  return {
    value: readValue(field.value),
    quote: asString(field.quote),
    verified: asBoolean(field.verified),
    flagged: asBoolean(field.flagged),
  };
}

function readStringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function readNumberOrNull(value: unknown): number | null {
  return asNumber(value);
}

function parseLine(value: unknown): LineEvidence {
  const line = asObject(value);
  if (line === null) {
    throw malformed("authorization line");
  }
  return {
    cpt_code: parseEvidence(line.cpt_code, readStringOrNull, "CPT code"),
    units_approved: parseEvidence(line.units_approved, readNumberOrNull, "approved units"),
    period: parseEvidence(line.period, readStringOrNull, "authorization period"),
  };
}

export function parseDraft(value: unknown): DraftAuthorization {
  const draft = asObject(value);
  if (draft === null) {
    throw malformed("authorization draft");
  }
  const id = asString(draft.id);
  const status = draft.status;
  if (id === null || (status !== "draft" && status !== "approved" && status !== "superseded")) {
    throw malformed("authorization draft");
  }
  if (!Array.isArray(draft.lines)) {
    throw malformed("authorization draft");
  }
  return {
    id,
    status,
    supersedes_id: asString(draft.supersedes_id),
    patient_ref: parseEvidence(draft.patient_ref, readStringOrNull, "patient reference"),
    payer: parseEvidence(draft.payer, readStringOrNull, "payer"),
    auth_number: parseEvidence(draft.auth_number, readStringOrNull, "authorization number"),
    start_date: parseEvidence(draft.start_date, readStringOrNull, "start date"),
    end_date: parseEvidence(draft.end_date, readStringOrNull, "end date"),
    lines: draft.lines.map(parseLine),
  };
}

export function parseMe(value: unknown): WorkspaceInfo {
  const me = asObject(value);
  if (me === null) {
    throw malformed("workspace snapshot");
  }
  const workspaceId = asString(me.workspace_id);
  const plan: Plan | null = me.plan === "free" || me.plan === "pro" ? me.plan : null;
  const usage = asNumber(me.usage);
  const limit = asNumber(me.limit);
  if (workspaceId === null || plan === null || usage === null || limit === null) {
    throw malformed("workspace snapshot");
  }
  return { workspaceId, plan, usage, limit };
}

export function parseSamples(value: unknown): SampleLetter[] {
  const samples = asObject(value);
  const letters = samples?.letters;
  if (!Array.isArray(letters)) {
    throw malformed("sample list");
  }
  return letters.flatMap((entry) => {
    const letter = asObject(entry);
    const id = letter === null ? null : asString(letter.id);
    const title = letter === null ? null : asString(letter.title);
    const text = letter === null ? null : asString(letter.text);
    if (id === null || title === null || text === null) {
      return [];
    }
    return [{ id, title, text }];
  });
}

const OUTCOMES: CheckOutcome[] = ["PASS", "WARN", "BLOCK"];
const RULES: RuleId[] = ["R0", "R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"];

function parseRule(value: unknown): RuleId {
  if (typeof value === "string" && (RULES as string[]).includes(value)) {
    return value as RuleId;
  }
  throw malformed("rule id");
}

function parseReason(value: unknown): RuleReason {
  const reason = asObject(value);
  if (reason === null || typeof reason.message !== "string") {
    throw malformed("rule reason");
  }
  return { rule: parseRule(reason.rule), message: reason.message };
}

function parseRow(value: unknown): CheckRowResult {
  const row = asObject(value);
  if (row === null) {
    throw malformed("check row");
  }
  const rowNumber = asNumber(row.row_number);
  const patientRef = asString(row.patient_ref);
  const payer = asString(row.payer);
  const cptCode = asString(row.cpt_code);
  const date = asString(row.date);
  const minutes = asNumber(row.minutes);
  const units = asNumber(row.units);
  const outcome = OUTCOMES.find((candidate) => candidate === row.result);
  if (
    rowNumber === null ||
    patientRef === null ||
    payer === null ||
    cptCode === null ||
    date === null ||
    minutes === null ||
    units === null ||
    outcome === undefined ||
    !Array.isArray(row.rules) ||
    !Array.isArray(row.reasons)
  ) {
    throw malformed("check row");
  }
  return {
    row_number: rowNumber,
    patient_ref: patientRef,
    payer,
    cpt_code: cptCode,
    date,
    minutes,
    units,
    result: outcome,
    rules: row.rules.map(parseRule),
    reasons: row.reasons.map(parseReason),
  };
}

export function parseCheckRun(value: unknown): CheckRun {
  const run = asObject(value);
  if (run === null) {
    throw malformed("check run");
  }
  const id = asString(run.id);
  if (id === null || !Array.isArray(run.results)) {
    throw malformed("check run");
  }
  return { id, results: run.results.map(parseRow) };
}
