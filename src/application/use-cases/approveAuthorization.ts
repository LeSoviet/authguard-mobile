import { fail, ok, type Result } from "@/application/ports/result";
import { failure, toFailure } from "@/application/ports/errors";
import type { ExtractionPort } from "@/application/ports/gateway";
import type { DraftAuthorization } from "@/domain/entities/authorization";
import { approvalGate } from "@/domain/services/approvalGate";

/**
 * Approve only after re-reading the draft: the gate must reflect the latest
 * flags. The API checks missing values only, so an unconfirmed flag would slip
 * through if the client did not stop here.
 */
export class ApproveAuthorization {
  constructor(private readonly extraction: ExtractionPort) {}

  async execute(id: string): Promise<Result<DraftAuthorization>> {
    try {
      const draft = await this.extraction.getDraft(id);
      const gate = approvalGate(draft);
      if (!gate.canApprove) {
        const blocked = failure(
          "approval_blocked",
          gate.missing.length > 0
            ? "Some required values are still missing."
            : "Every flagged value must be confirmed first.",
        );
        return fail({ ...blocked, missingFields: [...gate.missing, ...gate.unconfirmed] });
      }
      return ok(await this.extraction.approve(id));
    } catch (error) {
      return fail(toFailure(error));
    }
  }
}
