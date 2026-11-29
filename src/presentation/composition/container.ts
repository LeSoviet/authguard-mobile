import type {
  ChecksPort,
  ExtractionPort,
  WorkspacePort,
} from "@/application/ports/gateway";
import type { LocalStore } from "@/application/ports/localStore";
import { ApproveAuthorization } from "@/application/use-cases/approveAuthorization";
import { CheckDurations, CheckSession } from "@/application/use-cases/checkSession";
import {
  ConfirmField,
  ExtractLetter,
  LoadDraft,
  PatchDraft,
} from "@/application/use-cases/extractLetter";
import { LoadWorkspace } from "@/application/use-cases/loadWorkspace";
import {
  ClearSetup,
  LoadLocalState,
  ResetDemo,
  SaveHistory,
  SavePlanned,
  SaveSetup,
} from "@/application/use-cases/localState";
import { HttpAuthGuardGateway } from "@/infrastructure/api/httpAuthGuardGateway";
import { AsyncStorageLocalStore } from "@/infrastructure/storage/asyncStorageLocalStore";

/** Every API port in one object; the fake adapter and the HTTP one both satisfy it. */
export interface Gateway extends WorkspacePort, ExtractionPort, ChecksPort {}

/**
 * The single place that wires concrete adapters to use cases. Nothing else in the
 * app imports infrastructure; tests inject fakes through `deps`.
 */
export interface Container {
  loadWorkspace: LoadWorkspace;
  loadLocalState: LoadLocalState;
  extractLetter: ExtractLetter;
  loadDraft: LoadDraft;
  confirmField: ConfirmField;
  patchDraft: PatchDraft;
  approveAuthorization: ApproveAuthorization;
  checkSession: CheckSession;
  checkDurations: CheckDurations;
  saveSetup: SaveSetup;
  clearSetup: ClearSetup;
  saveHistory: SaveHistory;
  savePlanned: SavePlanned;
  resetDemo: ResetDemo;
}

export interface ContainerDeps {
  gateway?: Gateway;
  store?: LocalStore;
}

export function createContainer(deps: ContainerDeps = {}): Container {
  const gateway = deps.gateway ?? new HttpAuthGuardGateway();
  const store = deps.store ?? new AsyncStorageLocalStore();
  const checkSession = new CheckSession(gateway);

  return {
    loadWorkspace: new LoadWorkspace(gateway),
    loadLocalState: new LoadLocalState(store),
    extractLetter: new ExtractLetter(gateway),
    loadDraft: new LoadDraft(gateway),
    confirmField: new ConfirmField(gateway),
    patchDraft: new PatchDraft(gateway),
    approveAuthorization: new ApproveAuthorization(gateway),
    checkSession,
    checkDurations: new CheckDurations(checkSession),
    saveSetup: new SaveSetup(store),
    clearSetup: new ClearSetup(store),
    saveHistory: new SaveHistory(store),
    savePlanned: new SavePlanned(store),
    resetDemo: new ResetDemo(store),
  };
}
