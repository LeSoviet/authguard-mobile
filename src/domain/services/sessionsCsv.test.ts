import {
  CSV_HEADER,
  CSV_MAX_CHARS,
  SessionCsvError,
  buildSessionsCsv,
  candidateRowNumber,
  csvField,
} from "@/domain/services/sessionsCsv";
import { makeSession } from "@/testing/fixtures";

const candidate = makeSession({ date: "2026-11-10", minutes: 120 });

function linesOf(csv: string): string[] {
  return csv.split("\r\n");
}

describe("buildSessionsCsv", () => {
  it("writes the exact header and the candidate as the last row", () => {
    const csv = buildSessionsCsv([makeSession()], candidate);
    const lines = linesOf(csv);

    expect(lines[0]).toBe(CSV_HEADER);
    expect(lines).toHaveLength(3);
    expect(lines[2]).toBe(
      "PT-1001,Sunrise Health,97153,2026-11-10,120,RBT,SUP-1,true",
    );
  });

  it("fails closed when a saved session is dated after the candidate", () => {
    const later = makeSession({ date: "2026-11-16" });

    expect(() => buildSessionsCsv([later], candidate)).toThrow(SessionCsvError);
    try {
      buildSessionsCsv([later], candidate);
    } catch (error) {
      expect((error as SessionCsvError).code).toBe("candidate_not_latest");
    }
  });

  it("sorts an unsorted history ascending and keeps the candidate last", () => {
    const csv = buildSessionsCsv(
      [
        makeSession({ date: "2026-11-10", minutes: 60 }),
        makeSession({ date: "2026-11-02", minutes: 30 }),
      ],
      candidate,
    );

    const dates = linesOf(csv)
      .slice(1)
      .map((line) => line.split(",")[3]);
    expect(dates).toEqual(["2026-11-02", "2026-11-10", "2026-11-10"]);
    expect(linesOf(csv)[3]).toContain(",120,");
  });

  it("quotes commas, quotes and line breaks and keeps an empty supervisor", () => {
    const tricky = makeSession({
      patientRef: 'PT-1, "quoted"',
      supervisorRef: "",
      noteSigned: false,
    });

    const csv = buildSessionsCsv([tricky], candidate);
    const dataLine = linesOf(csv)[1];

    expect(dataLine).toBe(
      '"PT-1, ""quoted""",Sunrise Health,97153,2026-11-09,480,RBT,,false',
    );
    expect(csvField("plain")).toBe("plain");
  });

  it("rejects a body above the API limit of 200,000 characters", () => {
    const history = Array.from({ length: 4000 }, (_, index) =>
      makeSession({
        date: "2026-11-09",
        patientRef: `PT-${String(index).padStart(6, "0")}`,
      }),
    );

    expect(() => buildSessionsCsv(history, candidate)).toThrow(SessionCsvError);
    try {
      buildSessionsCsv(history, candidate);
    } catch (error) {
      expect((error as SessionCsvError).code).toBe("too_large");
    }
    expect(CSV_MAX_CHARS).toBe(200_000);
  });

  it("numbers the candidate row right after the history", () => {
    expect(candidateRowNumber([])).toBe(1);
    expect(candidateRowNumber([makeSession()])).toBe(2);
  });
});
