import type { DraftAuthorization } from "@/domain/entities/authorization";
import type { CheckRun } from "@/domain/entities/check";
import type { WorkspaceInfo } from "@/domain/entities/workspace";

/**
 * API ports. One small interface per concern so a fake only implements what a
 * use case needs and the transport stays replaceable.
 */

export interface SampleLetter {
  id: string;
  title: string;
  text: string;
}

export interface WorkspacePort {
  /** `GET /api/me`; must be awaited once before any other request. */
  me(): Promise<WorkspaceInfo>;
}

export interface FieldPatch {
  value?: string | number | null;
  quote?: string | null;
  confirm?: boolean;
}

export interface LinePatch {
  cpt_code: FieldPatch;
  units_approved: FieldPatch;
  period: FieldPatch;
}

export interface DraftPatch {
  patient_ref?: FieldPatch;
  payer?: FieldPatch;
  auth_number?: FieldPatch;
  start_date?: FieldPatch;
  end_date?: FieldPatch;
  lines?: LinePatch[];
  confirm?: string[];
}

export interface ExtractionPort {
  samples(): Promise<SampleLetter[]>;
  extract(text: string): Promise<DraftAuthorization>;
  getDraft(id: string): Promise<DraftAuthorization>;
  patch(id: string, patch: DraftPatch): Promise<DraftAuthorization>;
  approve(id: string): Promise<DraftAuthorization>;
}

export interface ChecksPort {
  /** `POST /api/checks`; the body is a self-contained history ending in the candidate. */
  runCheck(csv: string): Promise<CheckRun>;
}
