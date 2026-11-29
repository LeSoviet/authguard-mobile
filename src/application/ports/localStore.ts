import type { LocalState } from "@/domain/entities/state";

/** Device storage port: the only persistence the app has. */
export interface LocalStore {
  load(): Promise<LocalState>;
  save(state: LocalState): Promise<void>;
  /** Restore the seed state and return it. */
  reset(): Promise<LocalState>;
}
