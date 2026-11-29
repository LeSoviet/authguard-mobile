const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

interface Parts {
  year: number;
  month: number;
  day: number;
  weekday: number;
}

/** Parse `YYYY-MM-DD` without the device timezone shifting the day. */
function parseIsoDate(iso: string): Parts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match === null) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { year, month, day, weekday };
}

/** "Tuesday 10 November 2026" for the fixed demo date. */
export function formatDay(iso: string): string {
  const parts = parseIsoDate(iso);
  if (parts === null) {
    return iso;
  }
  const month = MONTHS[parts.month - 1] ?? "";
  const weekday = WEEKDAYS[parts.weekday] ?? "";
  return `${weekday} ${parts.day} ${month} ${parts.year}`;
}

/** "Tue 10 Nov" for compact rows. */
export function formatShortDay(iso: string): string {
  const parts = parseIsoDate(iso);
  if (parts === null) {
    return iso;
  }
  const month = SHORT_MONTHS[parts.month - 1] ?? "";
  const weekday = (WEEKDAYS[parts.weekday] ?? "").slice(0, 3);
  return `${weekday} ${parts.day} ${month}`;
}

export function formatMinutes(minutes: number): string {
  return `${minutes} min`;
}

export function formatUnits(units: number): string {
  return units === 1 ? "1 unit" : `${units} units`;
}

/** Human label for an evidence path such as `lines[0].units_approved`. */
export function fieldLabel(path: string): string {
  const line = /^lines\[(\d+)\]\.(.+)$/.exec(path);
  const base = line === null ? path : (line[2] ?? path);
  const label = FIELD_LABELS[base] ?? base;
  return line === null ? label : `Line ${Number(line[1]) + 1} · ${label}`;
}

const FIELD_LABELS: Record<string, string> = {
  patient_ref: "Patient reference",
  payer: "Payer",
  auth_number: "Authorization number",
  start_date: "Start date",
  end_date: "End date",
  cpt_code: "Service code",
  units_approved: "Approved units",
  period: "How units are counted",
  lines: "Service lines",
};
