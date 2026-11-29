/** Base URL of the API as seen from the phone. Only `EXPO_PUBLIC_*` is bundled. */

export function apiBaseUrl(): string | null {
  const raw = process.env.EXPO_PUBLIC_API_URL ?? "";
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (trimmed === "") {
    return null;
  }
  if (!/^https?:\/\/[^\s]+$/i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export const REQUEST_TIMEOUT_MS = 15_000;
/** Extraction waits on the model; the API caps it, so allow more room here. */
export const EXTRACTION_TIMEOUT_MS = 60_000;
