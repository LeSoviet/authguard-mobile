/** Workspace identity and quota snapshot from `GET /api/me`. */

export type Plan = "free" | "pro";

export interface WorkspaceInfo {
  workspaceId: string;
  plan: Plan;
  /** Extractions used in the current plan window. */
  usage: number;
  /** Extractions allowed in the current plan window. */
  limit: number;
}
