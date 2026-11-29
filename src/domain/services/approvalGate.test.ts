import { approvalGate, blockingPaths } from "@/domain/services/approvalGate";
import { evidence, makeDraft, makeLine } from "@/testing/fixtures";

describe("approvalGate", () => {
  it("lets a clean draft through", () => {
    const gate = approvalGate(makeDraft());

    expect(gate).toEqual({ missing: [], unconfirmed: [], canApprove: true });
  });

  it("blocks a draft with a missing value", () => {
    const gate = approvalGate(makeDraft({ auth_number: evidence<string>(null) }));

    expect(gate.missing).toEqual(["auth_number"]);
    expect(gate.canApprove).toBe(false);
    expect(blockingPaths(gate)).toEqual(["auth_number"]);
  });

  it("blocks one unconfirmed flag", () => {
    const gate = approvalGate(makeDraft({ payer: evidence("Sunrise Health", true) }));

    expect(gate.unconfirmed).toEqual(["payer"]);
    expect(gate.missing).toEqual([]);
    expect(gate.canApprove).toBe(false);
  });

  it("blocks every unconfirmed line flag with its path", () => {
    const gate = approvalGate(
      makeDraft({
        lines: [
          makeLine({ units_approved: evidence(40, true) }),
          makeLine({ period: evidence("per_week", true) }),
        ],
      }),
    );

    expect(gate.unconfirmed).toEqual([
      "lines[0].units_approved",
      "lines[1].period",
    ]);
    expect(gate.canApprove).toBe(false);
  });

  it("reports a draft with no lines as missing", () => {
    const gate = approvalGate(makeDraft({ lines: [] }));

    expect(gate.missing).toEqual(["lines"]);
    expect(gate.canApprove).toBe(false);
  });

  it("reports a missing line value instead of a flag", () => {
    const gate = approvalGate(makeDraft({ lines: [makeLine({ cpt_code: evidence<string>(null) })] }));

    expect(gate.missing).toEqual(["lines[0].cpt_code"]);
    expect(gate.unconfirmed).toEqual([]);
  });
});
