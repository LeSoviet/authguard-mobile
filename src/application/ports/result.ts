/** Minimal result type: failures are values, so the UI can render every state. */

import type { Failure } from "@/application/ports/errors";

export type Result<T> = { ok: true; value: T } | { ok: false; error: Failure };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function fail<T>(error: Failure): Result<T> {
  return { ok: false, error };
}
