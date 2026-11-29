/** In-memory doubles for the ports; used only by tests. */

import { AuthGuardApiError, type Failure } from "@/application/ports/errors";
import type {
  ChecksPort,
  DraftPatch,
  ExtractionPort,
  SampleLetter,
  WorkspacePort,
} from "@/application/ports/gateway";
import type { LocalStore } from "@/application/ports/localStore";
import type { DraftAuthorization } from "@/domain/entities/authorization";
import type { CheckRun } from "@/domain/entities/check";
import { createSeedState, type LocalState } from "@/domain/entities/state";
import type { WorkspaceInfo } from "@/domain/entities/workspace";

type Method = "me" | "samples" | "extract" | "getDraft" | "patch" | "approve" | "runCheck";

const WORKSPACE: WorkspaceInfo = { workspaceId: "ws-1", plan: "free", usage: 0, limit: 20 };

const EMPTY_RUN: CheckRun = { id: "run-1", results: [] };

export class FakeAuthGuardGateway implements WorkspacePort, ExtractionPort, ChecksPort {
  calls: string[] = [];
  failures: Partial<Record<Method, Failure>> = {};
  workspace: WorkspaceInfo = WORKSPACE;
  letters: SampleLetter[] = [{ id: "sunrise-golden", title: "Golden", text: "letter" }];
  draft: DraftAuthorization | null = null;
  approved: DraftAuthorization | null = null;
  run: CheckRun = EMPTY_RUN;
  lastCsv: string | null = null;
  lastPatch: DraftPatch | null = null;
  lastConfirmPath: string | null = null;

  private record(method: Method): void {
    const failing = this.failures[method];
    if (failing !== undefined) {
      throw new AuthGuardApiError(failing);
    }
    this.calls.push(method);
  }

  async me(): Promise<WorkspaceInfo> {
    this.record("me");
    return this.workspace;
  }

  async samples(): Promise<SampleLetter[]> {
    this.record("samples");
    return this.letters;
  }

  async extract(): Promise<DraftAuthorization> {
    this.record("extract");
    if (this.draft === null) {
      throw new AuthGuardApiError({
        kind: "unexpected",
        message: "fake has no draft",
        status: null,
        missingFields: [],
        csvErrors: [],
        quota: null,
      });
    }
    return this.draft;
  }

  async getDraft(): Promise<DraftAuthorization> {
    this.record("getDraft");
    if (this.draft === null) {
      throw new AuthGuardApiError({
        kind: "not_found",
        message: "authorization_not_found",
        status: 404,
        missingFields: [],
        csvErrors: [],
        quota: null,
      });
    }
    return this.draft;
  }

  async patch(_id: string, patch: DraftPatch): Promise<DraftAuthorization> {
    this.record("patch");
    this.lastPatch = patch;
    this.lastConfirmPath = patch.confirm?.[0] ?? null;
    return this.draft as DraftAuthorization;
  }

  async approve(): Promise<DraftAuthorization> {
    this.record("approve");
    return this.approved ?? (this.draft as DraftAuthorization);
  }

  async runCheck(csv: string): Promise<CheckRun> {
    this.record("runCheck");
    this.lastCsv = csv;
    return this.run;
  }
}

export class InMemoryLocalStore implements LocalStore {
  state: LocalState = createSeedState();
  saves = 0;

  async load(): Promise<LocalState> {
    return this.state;
  }

  async save(state: LocalState): Promise<void> {
    this.saves += 1;
    this.state = state;
  }

  async reset(): Promise<LocalState> {
    this.state = createSeedState();
    return this.state;
  }
}
