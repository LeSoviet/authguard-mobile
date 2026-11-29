import type { RuleId, RuleReason } from "@/domain/entities/check";

/**
 * Patient-facing copy for each rule id. The API message stays available as the
 * technical detail; this table only translates the id, it never decides a rule.
 */
export const RULE_COPY: Record<RuleId, string> = {
  R0: "Too short to bill. Choose a longer session.",
  R1: "No signed approval covers this patient on this date. The office needs to fix the authorization.",
  R2: "This date is covered, but this service is not listed on the approval. Ask the office to add it.",
  R3: "This week's approved time is already used up. Try a shorter session or another day.",
  R4: "Over the insurer's daily limit. Try a shorter session.",
  R5: "Needs a supervisor present and a signed note.",
  R6: "The approval ends soon. Plan the next sessions with the office.",
  R7: "At this pace the approved time runs out early. Check with the office.",
  R8: "No insurer rule is loaded for this service, so default counting was used. Ask the office to review.",
};

/** Copy for one reason: known ids are translated, unknown ones keep the API text. */
export function reasonCopy(reason: RuleReason): string {
  const copy: string | undefined = RULE_COPY[reason.rule];
  return copy ?? reason.message;
}
