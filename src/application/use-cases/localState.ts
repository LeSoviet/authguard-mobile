import { fail, ok, type Result } from "@/application/ports/result";
import { failure, toFailure } from "@/application/ports/errors";
import type { LocalStore } from "@/application/ports/localStore";
import type { CheckRowResult } from "@/domain/entities/check";
import type { SessionRecord, PlannedSession } from "@/domain/entities/session";
import type { LocalState, SetupState } from "@/domain/entities/state";

/** Read the persisted demo state; a corrupt store already falls back to the seed. */
export class LoadLocalState {
  constructor(private readonly store: LocalStore) {}

  async execute(): Promise<Result<LocalState>> {
    try {
      return ok(await this.store.load());
    } catch (error) {
      return fail(toFailure(error));
    }
  }
}

async function persist(
  store: LocalStore,
  next: LocalState,
): Promise<Result<LocalState>> {
  try {
    await store.save(next);
    return ok(next);
  } catch {
    return fail(failure("local_store", "Could not save this on the device."));
  }
}

/** Remember the approved authorization so setup does not spend another extraction. */
export class SaveSetup {
  constructor(private readonly store: LocalStore) {}

  execute(state: LocalState, setup: SetupState): Promise<Result<LocalState>> {
    return persist(this.store, { ...state, setup });
  }
}

/** Drop a saved authorization the API no longer knows (a new workspace cookie). */
export class ClearSetup {
  constructor(private readonly store: LocalStore) {}

  execute(state: LocalState): Promise<Result<LocalState>> {
    return persist(this.store, { ...state, setup: null });
  }
}

/**
 * Save a closed session. The decision reads the API result: a BLOCK row never
 * enters the history, and the app never re-evaluates a rule to allow it.
 */
export class SaveHistory {
  constructor(private readonly store: LocalStore) {}

  execute(
    state: LocalState,
    row: CheckRowResult,
    record: SessionRecord,
  ): Promise<Result<LocalState>> {
    if (row.result === "BLOCK") {
      return Promise.resolve(
        fail(failure("blocked_result", "This session is blocked and cannot be saved.")),
      );
    }
    return persist(this.store, { ...state, history: [...state.history, record] });
  }
}

/** Planned sessions live apart from the history and are never sent to the API. */
export class SavePlanned {
  constructor(private readonly store: LocalStore) {}

  execute(state: LocalState, planned: PlannedSession): Promise<Result<LocalState>> {
    const withoutSameDay = state.planned.filter(
      (entry) => entry.patientRef !== planned.patientRef || entry.date !== planned.date,
    );
    return persist(this.store, { ...state, planned: [...withoutSameDay, planned] });
  }
}

/** Reset restores the exact seed state; the API is never called to delete data. */
export class ResetDemo {
  constructor(private readonly store: LocalStore) {}

  async execute(): Promise<Result<LocalState>> {
    try {
      return ok(await this.store.reset());
    } catch {
      return fail(failure("local_store", "Could not reset the demo data."));
    }
  }
}
