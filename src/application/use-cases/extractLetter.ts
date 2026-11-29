import { fail, ok, type Result } from "@/application/ports/result";
import { failure, toFailure } from "@/application/ports/errors";
import type { DraftPatch, ExtractionPort } from "@/application/ports/gateway";
import type { DraftAuthorization } from "@/domain/entities/authorization";

/**
 * Load the golden demo letter and extract it.
 *
 * One extraction consumes quota, so the caller must offer the saved
 * authorization before calling this.
 */
export class ExtractLetter {
  constructor(private readonly extraction: ExtractionPort) {}

  async execute(): Promise<Result<DraftAuthorization>> {
    try {
      const letters = await this.extraction.samples();
      const letter = letters[0];
      if (letter === undefined) {
        return fail(
          failure("malformed_response", "The API returned no sample letter to extract."),
        );
      }
      return ok(await this.extraction.extract(letter.text));
    } catch (error) {
      return fail(toFailure(error));
    }
  }
}

/** Re-read a draft, e.g. after an edit or when re-entering setup. */
export class LoadDraft {
  constructor(private readonly extraction: ExtractionPort) {}

  async execute(id: string): Promise<Result<DraftAuthorization>> {
    try {
      return ok(await this.extraction.getDraft(id));
    } catch (error) {
      return fail(toFailure(error));
    }
  }
}

/** Confirm one flagged field; the API clears `flagged` on the returned draft. */
export class ConfirmField {
  constructor(private readonly extraction: ExtractionPort) {}

  async execute(id: string, path: string): Promise<Result<DraftAuthorization>> {
    try {
      return ok(await this.extraction.patch(id, { confirm: [path] }));
    } catch (error) {
      return fail(toFailure(error));
    }
  }
}

/** Edit one or more values in a draft; a set value also counts as confirmation. */
export class PatchDraft {
  constructor(private readonly extraction: ExtractionPort) {}

  async execute(id: string, patch: DraftPatch): Promise<Result<DraftAuthorization>> {
    try {
      return ok(await this.extraction.patch(id, patch));
    } catch (error) {
      return fail(toFailure(error));
    }
  }
}
