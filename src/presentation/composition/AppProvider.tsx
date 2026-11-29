import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { Failure } from "@/application/ports/errors";
import type { Result } from "@/application/ports/result";
import {
  createContainer as createDefaultContainer,
  type Container,
} from "@/presentation/composition/container";
import type { CheckRowResult } from "@/domain/entities/check";
import type { PlannedSession, SessionRecord } from "@/domain/entities/session";
import { createSeedState, type LocalState, type SetupState } from "@/domain/entities/state";
import type { WorkspaceInfo } from "@/domain/entities/workspace";

interface AppContextValue {
  ready: boolean;
  workspace: WorkspaceInfo | null;
  workspaceFailure: Failure | null;
  local: LocalState;
  notice: string | null;
  setNotice: (notice: string | null) => void;
  refreshWorkspace: () => Promise<void>;
  saveSetup: (setup: SetupState) => Promise<Result<LocalState>>;
  forgetSetup: () => Promise<void>;
  saveHistory: (row: CheckRowResult, record: SessionRecord) => Promise<Result<LocalState>>;
  savePlanned: (planned: PlannedSession) => Promise<Result<LocalState>>;
  resetDemo: () => Promise<boolean>;
  container: Container;
}

const AppContext = createContext<AppContextValue | null>(null);

interface AppProviderProps {
  children: ReactNode;
  /** Tests inject a container built from fake adapters. */
  container?: Container;
}

/**
 * Composition root for the session: loads the device state and awaits exactly one
 * `/api/me` before any other request, then verifies the saved authorization is
 * still in this workspace (the cookie is a new workspace after a full restart).
 */
export function AppProvider({ children, container }: AppProviderProps) {
  const [resolvedContainer] = useState<Container>(() => container ?? createDefaultContainer());
  const [ready, setReady] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspaceInfo | null>(null);
  const [workspaceFailure, setWorkspaceFailure] = useState<Failure | null>(null);
  const [local, setLocal] = useState<LocalState>(createSeedState);
  const [notice, setNotice] = useState<string | null>(null);
  const inFlight = useRef<Promise<Result<WorkspaceInfo>> | null>(null);

  /**
   * Single-flight `/api/me`: a second concurrent request would mint a second
   * workspace and the later cookie would win, orphaning the draft.
   */
  const loadWorkspaceOnce = useCallback((): Promise<Result<WorkspaceInfo>> => {
    const pending = inFlight.current;
    if (pending !== null) {
      return pending;
    }
    const request = resolvedContainer.loadWorkspace.execute();
    inFlight.current = request;
    return request.finally(() => {
      inFlight.current = null;
    });
  }, [resolvedContainer]);

  const refreshWorkspace = useCallback(async () => {
    const result = await loadWorkspaceOnce();
    if (result.ok) {
      setWorkspace(result.value);
      setWorkspaceFailure(null);
    } else {
      setWorkspace(null);
      setWorkspaceFailure(result.error);
    }
  }, [loadWorkspaceOnce]);

  /**
   * Mutations read the freshest state from a ref, never from the closure: two
   * quick actions (or a remount) must not write an older snapshot back.
   */
  const localRef = useRef<LocalState>(local);
  useEffect(() => {
    localRef.current = local;
  }, [local]);

  const applyLocal = useCallback((next: LocalState) => {
    localRef.current = next;
    setLocal(next);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap(): Promise<void> {
      const localResult = await resolvedContainer.loadLocalState.execute();
      if (cancelled) {
        return;
      }
      const stored = localResult.ok ? localResult.value : createSeedState();
      applyLocal(stored);
      if (!localResult.ok) {
        setNotice("The saved demo data could not be read. Showing the seed data.");
      }

      const workspaceResult = await loadWorkspaceOnce();
      if (cancelled) {
        return;
      }
      if (workspaceResult.ok) {
        setWorkspace(workspaceResult.value);
      } else {
        setWorkspaceFailure(workspaceResult.error);
      }

      const setup = stored.setup;
      if (setup !== null && workspaceResult.ok) {
        const draft = await resolvedContainer.loadDraft.execute(setup.authorizationId);
        if (cancelled) {
          return;
        }
        if (!draft.ok && draft.error.kind === "not_found") {
          const cleared = await resolvedContainer.clearSetup.execute(stored);
          if (!cancelled && cleared.ok) {
            applyLocal(cleared.value);
          }
          setNotice("The saved authorization is gone. Run the setup again to approve it.");
        }
      }

      if (!cancelled) {
        setReady(true);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [applyLocal, loadWorkspaceOnce, resolvedContainer]);

  const saveSetup = useCallback(
    async (setup: SetupState) => {
      const result = await resolvedContainer.saveSetup.execute(localRef.current, setup);
      if (result.ok) {
        applyLocal(result.value);
      }
      return result;
    },
    [applyLocal, resolvedContainer],
  );

  const forgetSetup = useCallback(async () => {
    const result = await resolvedContainer.clearSetup.execute(localRef.current);
    if (result.ok) {
      applyLocal(result.value);
    }
  }, [applyLocal, resolvedContainer]);

  const saveHistory = useCallback(
    async (row: CheckRowResult, record: SessionRecord) => {
      const result = await resolvedContainer.saveHistory.execute(
        localRef.current,
        row,
        record,
      );
      if (result.ok) {
        applyLocal(result.value);
      }
      return result;
    },
    [applyLocal, resolvedContainer],
  );

  const savePlanned = useCallback(
    async (planned: PlannedSession) => {
      const result = await resolvedContainer.savePlanned.execute(localRef.current, planned);
      if (result.ok) {
        applyLocal(result.value);
      }
      return result;
    },
    [applyLocal, resolvedContainer],
  );

  const resetDemo = useCallback(async () => {
    const result = await resolvedContainer.resetDemo.execute();
    if (result.ok) {
      applyLocal(result.value);
    }
    return result.ok;
  }, [applyLocal, resolvedContainer]);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      workspace,
      workspaceFailure,
      local,
      notice,
      setNotice,
      refreshWorkspace,
      saveSetup,
      forgetSetup,
      saveHistory,
      savePlanned,
      resetDemo,
      container: resolvedContainer,
    }),
    [
      ready,
      workspace,
      workspaceFailure,
      local,
      notice,
      refreshWorkspace,
      saveSetup,
      forgetSetup,
      saveHistory,
      savePlanned,
      resetDemo,
      resolvedContainer,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (value === null) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return value;
}
