import { serviceName } from "@/domain/services/serviceNames";

describe("serviceName", () => {
  it("names the demo services in plain language", () => {
    expect(serviceName("97153")).toBe("One-to-one therapy");
    expect(serviceName("97155")).toBe("Family session");
    expect(serviceName("97156")).toBe("Group session");
  });

  it("falls back to a generic name for unknown codes", () => {
    expect(serviceName("99999")).toBe("Therapy service");
  });

  it("ignores surrounding whitespace", () => {
    expect(serviceName(" 97153 ")).toBe("One-to-one therapy");
  });
});
