import { fail, ok, type Result } from "@/application/ports/result";
import { toFailure } from "@/application/ports/errors";
import type { WorkspacePort } from "@/application/ports/gateway";
import type { WorkspaceInfo } from "@/domain/entities/workspace";

/**
 * Identity first: every request that arrives without the workspace cookie mints
 * a new workspace, so the app awaits exactly one `/api/me` before anything else.
 */
export class LoadWorkspace {
  constructor(private readonly workspace: WorkspacePort) {}

  async execute(): Promise<Result<WorkspaceInfo>> {
    try {
      return ok(await this.workspace.me());
    } catch (error) {
      return fail(toFailure(error));
    }
  }
}
