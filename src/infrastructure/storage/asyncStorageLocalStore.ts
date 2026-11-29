import AsyncStorage from "@react-native-async-storage/async-storage";

import type { LocalStore } from "@/application/ports/localStore";
import { createSeedState, isLocalState, type LocalState } from "@/domain/entities/state";

/** One key: the demo state is small and always read as a whole. */
export const STORAGE_KEY = "authguard-field/state-v1";

/**
 * AsyncStorage adapter. A corrupt or unreadable store falls back to the seed
 * instead of crashing the app; the next save writes a clean value.
 */
export class AsyncStorageLocalStore implements LocalStore {
  async load(): Promise<LocalState> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const seed = createSeedState();
      await this.save(seed);
      return seed;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isLocalState(parsed)) {
        return parsed;
      }
    } catch {
      // fall through to a reset: an unreadable blob is not a demo state
    }
    return this.reset();
  }

  async save(state: LocalState): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  async reset(): Promise<LocalState> {
    const seed = createSeedState();
    await this.save(seed);
    return seed;
  }
}
