import { failure } from "@/application/ports/errors";
import { FakeAuthGuardGateway } from "@/application/testing/fakes";
import { ApproveAuthorization } from "@/application/use-cases/approveAuthorization";
import { evidence, makeDraft, makeLine } from "@/testing/fixtures";

describe("ApproveAuthorization", () => {
  it("approves a clean, fully verified draft", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = makeDraft();
    gateway.approved = makeDraft({ status: "approved" });

    const result = await new ApproveAuthorization(gateway).execute("draft-1");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.status).toBe("approved");
    }
    expect(gateway.calls).toEqual(["getDraft", "approve"]);
  });

  it("never calls approve while a required value is missing", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = makeDraft({ end_date: evidence<string>(null) });

    const result = await new ApproveAuthorization(gateway).execute("draft-1");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("approval_blocked");
      expect(result.error.missingFields).toEqual(["end_date"]);
    }
    expect(gateway.calls).toEqual(["getDraft"]);
  });

  it("never calls approve while a flag is unconfirmed", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = makeDraft({
      lines: [makeLine({ units_approved: evidence(40, true) })],
    });

    const result = await new ApproveAuthorization(gateway).execute("draft-1");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.missingFields).toEqual(["lines[0].units_approved"]);
    }
    expect(gateway.calls).not.toContain("approve");
  });

  it("reports an authorization the workspace does not know", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = null;

    const result = await new ApproveAuthorization(gateway).execute("draft-1");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("not_found");
    }
  });

  it("maps a 422 from the API without approving locally", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = makeDraft();
    gateway.failures.approve = failure("incomplete", "Missing fields.", 422);

    const result = await new ApproveAuthorization(gateway).execute("draft-1");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("incomplete");
    }
  });
});
