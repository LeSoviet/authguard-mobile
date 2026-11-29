/**
 * @jest-environment node
 *
 * End-to-end contract check against a running API (EXTRACTOR=fake).
 *
 * Skipped unless AUTHGUARD_API_URL is set, so `npm run check` stays hermetic:
 *   $env:AUTHGUARD_API_URL = "http://127.0.0.1:8000"; npm run test:api
 *
 * Node's fetch has no cookie jar, so the test attaches the workspace cookie the
 * way the Android native jar does; the app itself never reads it.
 */

import type { CheckRowResult } from "@/domain/entities/check";
import { CheckSession } from "@/application/use-cases/checkSession";
import { HttpAuthGuardGateway } from "@/infrastructure/api/httpAuthGuardGateway";

const API_URL = process.env.AUTHGUARD_API_URL;

const demoHistory = {
  patientRef: "PT-1001",
  payer: "Sunrise Health",
  cptCode: "97153",
  date: "2026-11-09",
  minutes: 480,
  providerRole: "RBT",
  supervisorRef: "SUP-1",
  noteSigned: true,
};

function installCookieJar(): void {
  const jar = new Map<string, string>();
  const realFetch = globalThis.fetch;

  globalThis.fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    if (jar.size > 0) {
      headers.set(
        "cookie",
        [...jar.entries()].map(([name, value]) => `${name}=${value}`).join("; "),
      );
    }
    const response = await realFetch(input, { ...init, headers });
    const cookies = response.headers.getSetCookie();
    for (const cookie of cookies) {
      const [pair] = cookie.split(";");
      if (pair === undefined) {
        continue;
      }
      const index = pair.indexOf("=");
      jar.set(pair.slice(0, index), pair.slice(index + 1));
    }
    return response;
  };
}

const describeApi = API_URL === undefined ? describe.skip : describe;

describeApi("AuthGuard API contract", () => {
  beforeAll(() => {
    process.env.EXPO_PUBLIC_API_URL = API_URL;
    installCookieJar();
  });

  it("runs me -> samples -> extract -> approve -> checks and matches the demo table", async () => {
    const gateway = new HttpAuthGuardGateway();
    const workspace = await gateway.me();
    expect(workspace.plan).toBe("free");
    expect(workspace.limit).toBe(20);

    const letters = await gateway.samples();
    const golden = letters.find((letter) => letter.id === "sunrise-golden");
    expect(golden).toBeDefined();

    const draft = await gateway.extract(golden?.text ?? "");
    expect(draft.status).toBe("draft");
    expect(draft.patient_ref.value).toBe("PT-1001");
    expect(draft.lines).toHaveLength(2);

    const approved = await gateway.approve(draft.id);
    expect(approved.status).toBe("approved");

    const checks = new CheckSession(gateway);
    const results: Record<number, CheckRowResult> = {};
    for (const minutes of [60, 90, 120, 150]) {
      const result = await checks.execute({
        history: [demoHistory],
        candidate: { ...demoHistory, date: "2026-11-10", minutes },
      });
      expect(result.ok).toBe(true);
      if (result.ok) {
        results[minutes] = result.value.row;
      }
    }

    expect(results[60]?.result).toBe("PASS");
    expect(results[90]?.result).toBe("PASS");
    expect(results[120]?.result).toBe("PASS");
    expect(results[150]?.result).toBe("BLOCK");
    expect(results[150]?.rules).toContain("R3");

    const nextWeek = await checks.execute({
      history: [demoHistory],
      candidate: { ...demoHistory, date: "2026-11-16", minutes: 150 },
    });
    expect(nextWeek.ok).toBe(true);
    if (nextWeek.ok) {
      expect(nextWeek.value.row.result).toBe("PASS");
    }

    const otherPatient = await checks.execute({
      history: [demoHistory],
      candidate: { ...demoHistory, patientRef: "PT-3001", date: "2026-11-10", minutes: 60 },
    });
    expect(otherPatient.ok).toBe(true);
    if (otherPatient.ok) {
      expect(otherPatient.value.row.result).toBe("BLOCK");
      expect(otherPatient.value.row.rules).toContain("R1");
    }

    const unsigned = await checks.execute({
      history: [demoHistory],
      candidate: { ...demoHistory, date: "2026-11-10", minutes: 120, noteSigned: false },
    });
    expect(unsigned.ok).toBe(true);
    if (unsigned.ok) {
      expect(unsigned.value.row.result).toBe("BLOCK");
      expect(unsigned.value.row.rules).toContain("R5");
    }
  }, 120_000);
});
