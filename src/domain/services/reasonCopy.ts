import type { RuleId, RuleReason } from "@/domain/entities/check";

/**
 * Patient-facing copy for each rule id. The API message stays available as the
 * technical detail; this table only translates the id, it never decides a rule.
 */
export const RULE_COPY: Record<RuleId, string> = {
  R0: "This session is too short to count as a billable unit.",
  R1: "No approved authorization covers this patient on this date.",
  R2: "The authorization covers this date but not this service code.",
  R3: "The approved units for this period are already used up.",
  R4: "This session would go over the payer's daily unit limit.",
  R5: "This service needs a supervisor and a signed session note.",
  R6: "The authorization ends soon. Plan the next sessions before it expires.",
  R7: "At this pace the approved units will run out before the authorization ends.",
  R8: "No payer rule is configured for this service, so default rounding was used.",
};

/** Copy for one reason: known ids are translated, unknown ones keep the API text. */
export function reasonCopy(reason: RuleReason): string {
  const copy: string | undefined = RULE_COPY[reason.rule];
  return copy ?? reason.message;
}
