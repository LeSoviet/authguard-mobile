import type { SessionRecord } from "@/domain/entities/session";

/** Fixed demo clock: the device clock never drives a rule. */
export const DEMO_DATE = "2026-11-10";

/** Second day offered by "Find another day" when the weekly bucket is exhausted. */
export const OTHER_DAY = "2026-11-16";

/** Payer and patients of the synthetic demo scenario. */
export const DEMO_PAYER = "Sunrise Health";
export const DEMO_REFS = {
  authorized: "PT-1001",
  unauthorized: "PT-3001",
} as const;

/** Service every demo session bills. */
export const DEMO_CPT = "97153";
export const DEMO_PROVIDER_ROLE = "RBT";
export const DEMO_SUPERVISOR = "SUP-1";

/** Seeded history: one signed 480-minute session on the Monday before the demo day. */
export const SEED_HISTORY: readonly SessionRecord[] = [
  {
    patientRef: DEMO_REFS.authorized,
    payer: DEMO_PAYER,
    cptCode: DEMO_CPT,
    date: "2026-11-09",
    minutes: 480,
    providerRole: DEMO_PROVIDER_ROLE,
    supervisorRef: DEMO_SUPERVISOR,
    noteSigned: true,
  },
];
