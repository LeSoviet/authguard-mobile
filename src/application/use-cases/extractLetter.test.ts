import { failure } from "@/application/ports/errors";
import { FakeAuthGuardGateway } from "@/application/testing/fakes";
import { ConfirmField, ExtractLetter } from "@/application/use-cases/extractLetter";
import { makeDraft } from "@/testing/fixtures";

describe("ExtractLetter", () => {
  it("extracts the first sample letter", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.letters = [
      { id: "sunrise-golden", title: "Golden", text: "the letter" },
      { id: "other", title: "Other", text: "another" },
    ];
    gateway.draft = makeDraft();

    const result = await new ExtractLetter(gateway).execute();

    expect(result.ok).toBe(true);
    expect(gateway.calls).toEqual(["samples", "extract"]);
  });

  it("stops when the API offers no letter", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.letters = [];

    const result = await new ExtractLetter(gateway).execute();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("malformed_response");
    }
    expect(gateway.calls).toEqual(["samples"]);
  });

  it("surfaces the quota failure untouched", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.failures.extract = {
      ...failure("quota_exceeded", "Free plan exhausted.", 402),
      quota: { plan: "free", usage: 20, limit: 20 },
    };

    const result = await new ExtractLetter(gateway).execute();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("quota_exceeded");
      expect(result.error.quota).toEqual({ plan: "free", usage: 20, limit: 20 });
    }
  });
});

describe("ConfirmField", () => {
  it("patches the flag path the API expects", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = makeDraft();

    const result = await new ConfirmField(gateway).execute("draft-1", "lines[0].cpt_code");

    expect(result.ok).toBe(true);
    expect(gateway.lastPatch).toEqual({ confirm: ["lines[0].cpt_code"] });
  });

  it("reports a rejected confirmation", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.failures.patch = failure("rejected", "Invalid field path.", 422);

    const result = await new ConfirmField(gateway).execute("draft-1", "nope");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe("rejected");
    }
  });
});
