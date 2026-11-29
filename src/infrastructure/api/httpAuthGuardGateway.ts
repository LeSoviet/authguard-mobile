import type {
  ChecksPort,
  DraftPatch,
  ExtractionPort,
  SampleLetter,
  WorkspacePort,
} from "@/application/ports/gateway";
import type { DraftAuthorization } from "@/domain/entities/authorization";
import type { CheckRun } from "@/domain/entities/check";
import type { WorkspaceInfo } from "@/domain/entities/workspace";
import { extractionTimeoutMs, requestJson } from "@/infrastructure/api/httpClient";
import { parseCheckRun, parseDraft, parseMe, parseSamples } from "@/infrastructure/api/parsers";

/**
 * HTTP adapter for the AuthGuard API.
 *
 * The workspace cookie is httpOnly; `credentials: "include"` lets the native
 * cookie jar attach it without the app ever reading it. No payload, letter text
 * or patient reference is logged here or anywhere else.
 */
export class HttpAuthGuardGateway implements WorkspacePort, ExtractionPort, ChecksPort {
  async me(): Promise<WorkspaceInfo> {
    return parseMe(await requestJson("/api/me"));
  }

  async samples(): Promise<SampleLetter[]> {
    return parseSamples(await requestJson("/api/samples"));
  }

  async extract(text: string): Promise<DraftAuthorization> {
    return parseDraft(
      await requestJson("/api/extractions", {
        method: "POST",
        body: { text },
        timeoutMs: extractionTimeoutMs,
      }),
    );
  }

  async getDraft(id: string): Promise<DraftAuthorization> {
    return parseDraft(await requestJson(`/api/authorizations/${encodeURIComponent(id)}`));
  }

  async patch(id: string, patch: DraftPatch): Promise<DraftAuthorization> {
    return parseDraft(
      await requestJson(`/api/authorizations/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { ...patch },
      }),
    );
  }

  async approve(id: string): Promise<DraftAuthorization> {
    return parseDraft(
      await requestJson(`/api/authorizations/${encodeURIComponent(id)}/approve`, {
        method: "POST",
      }),
    );
  }

  async runCheck(csv: string): Promise<CheckRun> {
    return parseCheckRun(await requestJson("/api/checks", { method: "POST", body: { csv } }));
  }
}
