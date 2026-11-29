import type { Plan } from "@/domain/entities/workspace";

/**
 * Typed failures. `kind` drives the screen state; `message` is safe to show and
 * never carries letter text, values, patient refs or a response body.
 */
export type FailureKind =
  | "not_configured"
  | "network"
  | "timeout"
  | "quota_exceeded"
  | "daily_cap"
  | "unavailable"
  | "not_found"
  | "conflict"
  | "invalid_csv"
  | "incomplete"
  | "rejected"
  | "server"
  | "malformed_response"
  | "approval_blocked"
  | "blocked_result"
  | "local_store"
  | "unexpected";

export interface CsvRowError {
  row: number;
  message: string;
}

export interface QuotaSnapshot {
  plan: Plan;
  usage: number;
  limit: number;
}

export interface Failure {
  kind: FailureKind;
  message: string;
  /** HTTP status when the failure came from the API. */
  status: number | null;
  missingFields: string[];
  csvErrors: CsvRowError[];
  quota: QuotaSnapshot | null;
}

export function failure(kind: FailureKind, message: string, status: number | null = null): Failure {
  return { kind, message, status, missingFields: [], csvErrors: [], quota: null };
}

/** Error thrown by HTTP adapters; use cases turn it into a Failure value. */
export class AuthGuardApiError extends Error {
  readonly failure: Failure;

  constructor(value: Failure) {
    super(value.message);
    this.name = "AuthGuardApiError";
    this.failure = value;
  }
}

/** Map any thrown value onto a Failure without leaking payload details. */
export function toFailure(error: unknown): Failure {
  if (error instanceof AuthGuardApiError) {
    return error.failure;
  }
  return failure("unexpected", "Something went wrong while talking to the API.");
}
