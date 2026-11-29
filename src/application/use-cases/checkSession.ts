import { fail, ok, type Result } from "@/application/ports/result";
import { failure, toFailure } from "@/application/ports/errors";
import type { ChecksPort } from "@/application/ports/gateway";
import type { CheckRowResult, CheckRun } from "@/domain/entities/check";
import type { SessionRecord } from "@/domain/entities/session";
import type { DurationOption } from "@/domain/services/durationOptions";
import { candidateResult } from "@/domain/services/candidateResult";
import {
  SessionCsvError,
  buildSessionsCsv,
  candidateRowNumber,
} from "@/domain/services/sessionsCsv";

export interface CheckSessionResult {
  run: CheckRun;
  row: CheckRowResult;
}

export interface CheckSessionInput {
  /** Sessions already saved on this device. */
  history: SessionRecord[];
  /** The session being asked about; it is also the last CSV row. */
  candidate: SessionRecord;
}

/**
 * Ask the API about one session. The engine only counts the rows it receives, so
 * every request carries the saved history plus the candidate.
 */
export class CheckSession {
  constructor(private readonly checks: ChecksPort) {}

  async execute(input: CheckSessionInput): Promise<Result<CheckSessionResult>> {
    let csv: string;
    try {
      csv = buildSessionsCsv(input.history, input.candidate);
    } catch (error) {
      if (error instanceof SessionCsvError) {
        return fail(
          failure(
            "invalid_csv",
            error.code === "too_large"
              ? "This history is too large to check. Reset the demo and try again."
              : "A saved session is dated after this one, so it cannot be checked in order.",
          ),
        );
      }
      return fail(toFailure(error));
    }

    try {
      const run = await this.checks.runCheck(csv);
      const found = candidateResult(run, candidateRowNumber(input.history));
      if (!found.ok) {
        return fail(
          failure(
            "malformed_response",
            "The API did not return a usable result for this session.",
          ),
        );
      }
      return ok({ run, row: found.row });
    } catch (error) {
      return fail(toFailure(error));
    }
  }
}

export interface DurationCheck {
  minutes: DurationOption;
  /** A failed option is never treated as allowed. */
  result: Result<CheckRowResult>;
}

/**
 * One request per duration. Failures are kept per option so a single timeout
 * does not hide the durations that were verified.
 */
export class CheckDurations {
  constructor(private readonly checkSession: CheckSession) {}

  async execute(
    history: SessionRecord[],
    base: Omit<SessionRecord, "minutes">,
    options: readonly DurationOption[],
  ): Promise<DurationCheck[]> {
    const checks: DurationCheck[] = [];
    for (const minutes of options) {
      const result = await this.checkSession.execute({
        history,
        candidate: { ...base, minutes },
      });
      checks.push({
        minutes,
        result: result.ok ? ok(result.value.row) : fail(result.error),
      });
    }
    return checks;
  }
}
