import { failure } from "@/application/ports/errors";
import { FakeAuthGuardGateway } from "@/application/testing/fakes";
import { LoadWorkspace } from "@/application/use-cases/loadWorkspace";

describe("LoadWorkspace", () => {
  it("returns the plan and quota snapshot", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.workspace = { workspaceId: "ws-9", plan: "pro", usage: 4, limit: 100 };

    const result = await new LoadWorkspace(gateway).execute();

    expect(result).toEqual({
      ok: true,
      value: { workspaceId: "ws-9", plan: "pro", usage: 4, limit: 100 },
    });
  });

  it("returns a typed failure when the API cannot be reached", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.failures.me = failure("network", "The API is unreachable.");

    const result = await new LoadWorkspace(gateway).execute();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("network");
    }
  });

  it("keeps the HTTP status of a server error", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.failures.me = failure("server", "The API failed.", 500);

    const result = await new LoadWorkspace(gateway).execute();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.status).toBe(500);
    }
  });
});
