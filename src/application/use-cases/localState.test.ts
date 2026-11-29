import { InMemoryLocalStore } from "@/application/testing/fakes";
import {
  ClearSetup,
  ResetDemo,
  SaveHistory,
  SavePlanned,
  SaveSetup,
} from "@/application/use-cases/localState";
import { DEMO_REFS, SEED_HISTORY } from "@/domain/demo";
import { createSeedState } from "@/domain/entities/state";
import { makeRow, makeSession } from "@/testing/fixtures";

describe("local state use cases", () => {
  it("refuses to save a blocked session to the history", async () => {
    const store = new InMemoryLocalStore();
    const state = createSeedState();

    const result = await new SaveHistory(store).execute(
      state,
      makeRow({ result: "BLOCK", rules: ["R3"] }),
      makeSession({ date: "2026-11-10", minutes: 150 }),
    );

    expect(result.ok).toBe(false);
    expect(store.saves).toBe(0);
    expect(store.state.history).toHaveLength(1);
  });

  it("saves a pass and keeps the seeded row", async () => {
    const store = new InMemoryLocalStore();
    const state = createSeedState();
    const record = makeSession({ date: "2026-11-10", minutes: 120 });

    const result = await new SaveHistory(store).execute(state, makeRow({ result: "PASS" }), record);

    expect(result.ok).toBe(true);
    expect(store.state.history).toEqual([...SEED_HISTORY, record]);
  });

  it("saves a warned session too: only BLOCK is excluded", async () => {
    const store = new InMemoryLocalStore();

    const result = await new SaveHistory(store).execute(
      createSeedState(),
      makeRow({ result: "WARN", rules: ["R6"] }),
      makeSession({ date: "2026-11-10" }),
    );

    expect(result.ok).toBe(true);
    expect(store.state.history).toHaveLength(2);
  });

  it("keeps one planned entry per patient and day", async () => {
    const store = new InMemoryLocalStore();
    const first = await new SavePlanned(store).execute(createSeedState(), {
      patientRef: DEMO_REFS.authorized,
      date: "2026-11-16",
      minutes: 150,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }

    const second = await new SavePlanned(store).execute(first.value, {
      patientRef: DEMO_REFS.authorized,
      date: "2026-11-16",
      minutes: 120,
    });

    expect(second.ok).toBe(true);
    expect(store.state.planned).toEqual([
      { patientRef: DEMO_REFS.authorized, date: "2026-11-16", minutes: 120 },
    ]);
  });

  it("stores and clears the approved authorization", async () => {
    const store = new InMemoryLocalStore();
    const setup = {
      authorizationId: "draft-1",
      approvedAt: "2026-11-29T12:00:00.000Z",
      patientRef: "PT-1001",
      payer: "Sunrise Health",
    };

    const saved = await new SaveSetup(store).execute(createSeedState(), setup);
    expect(saved.ok).toBe(true);
    expect(store.state.setup).toEqual(setup);

    const cleared = await new ClearSetup(store).execute(store.state);
    expect(cleared.ok).toBe(true);
    expect(store.state.setup).toBeNull();
  });

  it("resets to exactly the seed state", async () => {
    const store = new InMemoryLocalStore();
    store.state = {
      setup: null,
      history: [],
      planned: [{ patientRef: "PT-1001", date: "2026-11-16", minutes: 60 }],
    };

    const result = await new ResetDemo(store).execute();

    expect(result.ok).toBe(true);
    expect(store.state).toEqual(createSeedState());
    expect(store.state.history).toHaveLength(1);
    expect(store.state.planned).toHaveLength(0);
  });
});
