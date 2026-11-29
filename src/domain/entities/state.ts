import { SEED_HISTORY } from "@/domain/demo";
import type { PlannedSession, SessionRecord } from "@/domain/entities/session";

/** Locally saved setup: the approval this device reuses instead of spending quota. */
export interface SetupState {
  authorizationId: string;
  approvedAt: string;
  patientRef: string;
  payer: string;
}

export interface LocalState {
  setup: SetupState | null;
  history: SessionRecord[];
  planned: PlannedSession[];
}

/** The exact state a first launch (or a demo reset) starts from. */
export function createSeedState(): LocalState {
  return {
    setup: null,
    history: SEED_HISTORY.map((record) => ({ ...record })),
    planned: [],
  };
}

/** True when the value has the shape of a persisted state object. */
export function isLocalState(value: unknown): value is LocalState {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<LocalState>;
  return (
    (candidate.setup === null || isSetupState(candidate.setup)) &&
    Array.isArray(candidate.history) &&
    candidate.history.every(isSessionRecord) &&
    Array.isArray(candidate.planned) &&
    candidate.planned.every(isPlannedSession)
  );
}

function isSetupState(value: unknown): value is SetupState {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const setup = value as Partial<SetupState>;
  return (
    typeof setup.authorizationId === "string" &&
    typeof setup.approvedAt === "string" &&
    typeof setup.patientRef === "string" &&
    typeof setup.payer === "string"
  );
}

function isSessionRecord(value: unknown): value is SessionRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Partial<SessionRecord>;
  return (
    typeof record.patientRef === "string" &&
    typeof record.payer === "string" &&
    typeof record.cptCode === "string" &&
    typeof record.date === "string" &&
    typeof record.minutes === "number" &&
    typeof record.providerRole === "string" &&
    typeof record.supervisorRef === "string" &&
    typeof record.noteSigned === "boolean"
  );
}

function isPlannedSession(value: unknown): value is PlannedSession {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const planned = value as Partial<PlannedSession>;
  return (
    typeof planned.patientRef === "string" &&
    typeof planned.date === "string" &&
    typeof planned.minutes === "number"
  );
}
