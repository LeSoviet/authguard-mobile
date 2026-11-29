import { failure } from "@/application/ports/errors";
import { FakeAuthGuardGateway } from "@/application/testing/fakes";
import { CheckDurations, CheckSession } from "@/application/use-cases/checkSession";
import { makeRow, makeRun, makeSession } from "@/testing/fixtures";

const candidate = makeSession({ date: "2026-11-10", minutes: 120 });

describe("CheckSession", () => {
  it("sends the history plus the candidate and returns the candidate row", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.run = makeRun([
      makeRow({ row_number: 1, result: "PASS" }),
      makeRow({ row_number: 2, result: "BLOCK", rules: ["R3"], reasons: [] }),
    ]);

    const result = await new CheckSession(gateway).execute({
      history: [makeSession()],
      candidate,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.row.result).toBe("BLOCK");
      expect(result.value.run.results).toHaveLength(2);
    }
    const csv = gateway.lastCsv ?? "";
    const lines = csv.split("\r\n");
    expect(lines[0]).toContain("patient_ref,payer,cpt_code,date");
    expect(lines[2]).toBe("PT-1001,Sunrise Health,97153,2026-11-10,120,RBT,SUP-1,true");
  });

  it("fails closed when the API cannot be reached", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.failures.runCheck = failure("network", "The API is unreachable.");

    const result = await new CheckSession(gateway).execute({
      history: [],
      candidate,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("network");
    }
  });

  it("rejects a response without the candidate row", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.run = makeRun([makeRow({ row_number: 0 })]);

    const result = await new CheckSession(gateway).execute({
      history: [makeSession()],
      candidate,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("malformed_response");
    }
  });

  it("maps an invalid CSV rejection to a local, readable failure", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.failures.runCheck = {
      ...failure("invalid_csv", "The CSV was rejected.", 422),
      csvErrors: [{ row: 2, message: "minutes must be an integer" }],
    };

    const result = await new CheckSession(gateway).execute({
      history: [makeSession()],
      candidate,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("invalid_csv");
      expect(result.error.csvErrors).toHaveLength(1);
    }
  });

  it("refuses to check a candidate older than the saved history", async () => {
    const gateway = new FakeAuthGuardGateway();

    const result = await new CheckSession(gateway).execute({
      history: [makeSession({ date: "2026-11-16" })],
      candidate,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("invalid_csv");
    }
    expect(gateway.calls).toEqual([]);
  });
});

describe("CheckDurations", () => {
  it("runs one request per option and keeps a failure per option", async () => {
    const gateway = new FakeAuthGuardGateway();
    let call = 0;
    gateway.runCheck = async (csv: string) => {
      call += 1;
      if (call === 2) {
        throw new Error("boom");
      }
      return makeRun([makeRow({ row_number: 1, minutes: 60, result: "PASS" })]);
    };

    const checks = await new CheckDurations(new CheckSession(gateway)).execute(
      [],
      { patientRef: candidate.patientRef, payer: candidate.payer, cptCode: candidate.cptCode, date: candidate.date, providerRole: candidate.providerRole, supervisorRef: candidate.supervisorRef, noteSigned: candidate.noteSigned },
      [60, 90, 120],
    );

    expect(checks.map((check) => check.minutes)).toEqual([60, 90, 120]);
    expect(checks[0]?.result.ok).toBe(true);
    expect(checks[1]?.result.ok).toBe(false);
    expect(checks[2]?.result.ok).toBe(true);
  });
});
