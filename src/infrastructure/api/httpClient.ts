import {
  AuthGuardApiError,
  failure,
  type CsvRowError,
  type Failure,
} from "@/application/ports/errors";
import type { Plan } from "@/domain/entities/workspace";
import { apiBaseUrl, EXTRACTION_TIMEOUT_MS, REQUEST_TIMEOUT_MS } from "@/infrastructure/api/config";

/** JSON object read from a response or a request body. */
export type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

function readCsvErrors(detail: JsonObject): CsvRowError[] {
  const errors = detail.errors;
  if (!Array.isArray(errors)) {
    return [];
  }
  return errors.flatMap((entry) => {
    const error = asObject(entry);
    if (error === null || typeof error.row !== "number" || typeof error.message !== "string") {
      return [];
    }
    return [{ row: error.row, message: error.message }];
  });
}

function readMissingFields(detail: JsonObject): string[] {
  const fields = detail.missing_fields;
  return Array.isArray(fields) ? fields.filter((field): field is string => typeof field === "string") : [];
}

function readQuota(detail: JsonObject): Failure["quota"] {
  const plan = detail.plan;
  if (plan !== "free" && plan !== "pro") {
    return null;
  }
  if (typeof detail.usage !== "number" || typeof detail.limit !== "number") {
    return null;
  }
  return { plan: plan as Plan, usage: detail.usage, limit: detail.limit };
}

/** Map one HTTP error response onto a typed failure; never copy the body into a message. */
function mapErrorResponse(status: number, body: unknown): Failure {
  const detail = asObject(body)?.detail;
  const detailObject = asObject(detail);

  switch (status) {
    case 402: {
      const mapped = failure("quota_exceeded", "This workspace has no extractions left.", status);
      return { ...mapped, quota: detailObject === null ? null : readQuota(detailObject) };
    }
    case 429:
      return failure("daily_cap", "The daily extraction limit was reached. Try again tomorrow.", status);
    case 503:
      return failure("unavailable", "The letter extractor is not available right now.", status);
    case 404:
      return failure("not_found", "The API does not know this authorization in this workspace.", status);
    case 409:
      return failure("conflict", "This authorization can no longer be changed.", status);
    case 422: {
      if (detailObject?.error === "invalid_csv") {
        const mapped = failure("invalid_csv", "The API rejected the session list.", status);
        return { ...mapped, csvErrors: readCsvErrors(detailObject) };
      }
      if (detailObject?.error === "incomplete_authorization") {
        const mapped = failure("incomplete", "The authorization is missing required values.", status);
        return { ...mapped, missingFields: readMissingFields(detailObject) };
      }
      return failure("rejected", "The API rejected that value.", status);
    }
    default:
      if (status >= 500) {
        return failure("server", "The API failed. Nothing was verified.", status);
      }
      return failure("rejected", "The API refused the request.", status);
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: JsonObject;
  timeoutMs?: number;
}

/**
 * One JSON request against `EXPO_PUBLIC_API_URL`.
 *
 * The workspace cookie is httpOnly and handled by the native cookie jar, so the
 * app never reads or writes it. Failures are typed and carry no payload data.
 */
export async function requestJson(path: string, options: RequestOptions = {}): Promise<unknown> {
  const baseUrl = apiBaseUrl();
  if (baseUrl === null) {
    throw new AuthGuardApiError(
      failure(
        "not_configured",
        "Set EXPO_PUBLIC_API_URL to the address of the AuthGuard API.",
      ),
    );
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    const body = options.body === undefined ? null : JSON.stringify(options.body);
    if (body !== null) {
      headers["Content-Type"] = "application/json";
    }
    response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? "GET",
      headers,
      credentials: "include",
      signal: controller.signal,
      ...(body === null ? {} : { body }),
    });
  } catch {
    throw new AuthGuardApiError(
      controller.signal.aborted
        ? failure("timeout", "The API did not answer in time.")
        : failure("network", "Cannot reach the API. Check the Wi-Fi and the API address."),
    );
  } finally {
    clearTimeout(timer);
  }

  let body: unknown = null;
  const text = await response.text().catch(() => "");
  if (text !== "") {
    try {
      body = JSON.parse(text);
    } catch {
      throw new AuthGuardApiError(
        failure("malformed_response", "The API answered with something that is not JSON."),
      );
    }
  }

  if (!response.ok) {
    throw new AuthGuardApiError(mapErrorResponse(response.status, body));
  }
  return body;
}

export const extractionTimeoutMs = EXTRACTION_TIMEOUT_MS;
