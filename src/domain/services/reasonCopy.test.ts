import type { RuleId, RuleReason } from "@/domain/entities/check";
import { RULE_COPY, reasonCopy } from "@/domain/services/reasonCopy";

const ALL_RULES: RuleId[] = ["R0", "R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"];

describe("reasonCopy", () => {
  it("has plain-language copy for every rule id", () => {
    for (const rule of ALL_RULES) {
      const copy = RULE_COPY[rule];
      expect(typeof copy).toBe("string");
      expect(copy.length).toBeGreaterThan(10);
      expect(copy).not.toContain(rule);
    }
  });

  it("translates a known reason and keeps the API message out of the copy", () => {
    const reason: RuleReason = {
      rule: "R5",
      message: "97153 requires a supervisor ref and a signed note",
    };

    expect(reasonCopy(reason)).toBe(RULE_COPY.R5);
  });

  it("falls back to the API message for an unknown rule", () => {
    const reason = { rule: "R99", message: "the API said this" } as unknown as RuleReason;

    expect(reasonCopy(reason)).toBe("the API said this");
  });
});
