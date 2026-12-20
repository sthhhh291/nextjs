import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isValid,
  min,
  parseISO,
  startOfMonth,
  startOfYear,
} from "date-fns";
import { sumCash } from "@/lib/income";
import type { Income, Totals } from "@/types";

/** One column of a chart and one row of its table. Days are "yyyy-MM-dd". */
export type Period = {
  begin: string;
  end: string;
  /** Short name for the chart's axis, e.g. "Jan". */
  label: string;
  /** Full name for tooltips and tables, e.g. "January 2026". */
  name: string;
};

const FIRST_YEAR = 2004;

const day = (date: Date) => format(date, "yyyy-MM-dd");

/** The years that can be reported on, newest first. */
export function reportYears(today: string): number[] {
  const last = Number(today.slice(0, 4));
  return Array.from({ length: last - FIRST_YEAR + 1 }, (_, i) => last - i);
}

/** The year from a page's `?year=`, or this year. */
export function parseYear(value: unknown, today: string): number {
  const year = Number(value);
  return reportYears(today).includes(year) ? year : Number(today.slice(0, 4));
}

export function monthsOf(year: number): Period[] {
  return Array.from({ length: 12 }, (_, i) => {
    const first = new Date(year, i, 1);
    return {
      begin: day(first),
      end: day(endOfMonth(first)),
      label: format(first, "MMM"),
      name: format(first, "MMMM yyyy"),
    };
  });
}

export function quartersOf(year: number): Period[] {
  return Array.from({ length: 4 }, (_, i) => {
    const first = new Date(year, i * 3, 1);
    const last = endOfMonth(addMonths(first, 2));
    return {
      begin: day(first),
      end: day(last),
      label: `Q${i + 1}`,
      name: `Q${i + 1} ${year} (${format(first, "MMM")}–${format(last, "MMM")})`,
    };
  });
}

export function weeksOf(year: number): Period[] {
  return splitRange(`${year}-01-01`, `${year}-12-31`, "week");
}

/** The last `count` whole years, up to and including this one. */
export function yearsTo(today: string, count: number): Period[] {
  const last = Number(today.slice(0, 4));
  return splitRange(`${last - count + 1}-01-01`, `${last}-12-31`, "year");
}

/** Every year on record, with anything dated outside them at either end. */
export function allYears(today: string): Period[] {
  const last = Number(today.slice(0, 4));
  return [
    {
      begin: "1900-01-01",
      end: `${FIRST_YEAR - 1}-12-31`,
      label: "Before",
      name: `Before ${FIRST_YEAR}`,
    },
    ...splitRange(`${FIRST_YEAR}-01-01`, `${last}-12-31`, "year"),
    {
      begin: `${last + 1}-01-01`,
      end: "2099-12-31",
      label: "After",
      name: `After ${last}`,
    },
  ];
}

/** The range from a page's `?from=&to=`, or this year so far. */
export function parseRange(from: unknown, to: unknown, today: string) {
  const isDay = (value: unknown): value is string =>
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    isValid(parseISO(value));
  if (isDay(from) && isDay(to) && from <= to && from >= `${FIRST_YEAR}-01-01`) {
    return { from, to };
  }
  return { from: `${today.slice(0, 4)}-01-01`, to: today };
}

type Unit = "day" | "week" | "month" | "year";

// Splits a range into days, weeks (from Sunday), months or years; unless told
// which, whichever gives a readable number of columns. The first and last are
// cut to fit the range.
export function splitRange(from: string, to: string, by?: Unit): Period[] {
  const first = parseISO(from);
  const last = parseISO(to);
  const days = differenceInCalendarDays(last, first) + 1;
  const unit: Unit =
    by ??
    (days <= 14 ? "day"
    : days <= 120 ? "week"
    : days <= 366 * 3 ? "month"
    : "year");

  const periods: Period[] = [];
  for (let start = first; start <= last; ) {
    const unitEnd =
      unit === "day" ? start
      : unit === "week" ? endOfWeek(start)
      : unit === "month" ? endOfMonth(start)
      : endOfYear(start);
    const end = min([unitEnd, last]);
    const range = `${format(start, "MMM d")} – ${format(end, "MMM d, yyyy")}`;
    const wholeMonth =
      day(start) === day(startOfMonth(start)) &&
      day(end) === day(endOfMonth(start));
    const wholeYear =
      day(start) === day(startOfYear(start)) &&
      day(end) === day(endOfYear(start));
    periods.push({
      begin: day(start),
      end: day(end),
      label:
        unit === "year" ? format(start, "yyyy")
        : unit === "month" ?
          format(start, days > 366 ? "MMM yy" : "MMM")
        : format(start, "MMM d"),
      name:
        unit === "day" ? format(start, "EEE, MMM d, yyyy")
        : unit === "month" && wholeMonth ? format(start, "MMMM yyyy")
        : unit === "year" && wholeYear ? format(start, "yyyy")
        : range,
    });
    start = addDays(end, 1);
  }
  return periods;
}

/** Ranges offered as one-click choices on the custom report. */
export function presetRanges(today: string) {
  const now = parseISO(today);
  const lastMonth = addMonths(startOfMonth(now), -1);
  const lastYear = addYears(startOfYear(now), -1);
  return [
    { label: "This month", from: day(startOfMonth(now)), to: today },
    {
      label: "Last month",
      from: day(lastMonth),
      to: day(endOfMonth(lastMonth)),
    },
    { label: "This year", from: day(startOfYear(now)), to: today },
    { label: "Last year", from: day(lastYear), to: day(endOfYear(lastYear)) },
  ];
}

const totalKeys = [
  "labor_total",
  "parts_total",
  "oil_total",
  "sub_total",
  "shop_fees",
  "tax",
  "grand_total",
  "cost_total",
  "margin",
  "parts_margin",
] as const;

export type EstimateSums = Record<(typeof totalKeys)[number], number>;

// Adds up totals. The API sends null for a period without estimates.
export function sumTotals(list: (Totals | EstimateSums | null)[]): EstimateSums {
  const sums = Object.fromEntries(
    totalKeys.map((key) => [key, 0]),
  ) as EstimateSums;
  for (const totals of list) {
    for (const key of totalKeys) sums[key] += Number(totals?.[key]) || 0;
  }
  return sums;
}

/** Income entries dated in a period, both ends included. */
export function entriesBetween(entries: Income[], begin: string, end: string) {
  return entries.filter(({ date }) => {
    const entryDay = date.slice(0, 10);
    return entryDay >= begin && entryDay <= end;
  });
}

// Money in (or out) by who it came from (or went to), largest first. Names
// typed differently ("Cash", "cash ") count as one; past `limit` names, the
// smallest are combined.
export function cashByPayee(
  entries: Income[],
  direction: "in" | "out",
  limit = 8,
) {
  const groups = new Map<string, { name: string; entries: Income[] }>();
  for (const entry of entries) {
    if (direction === "in" ? entry.amount <= 0 : entry.amount >= 0) continue;
    const name = entry.payee?.trim() || "No name";
    const key = name.toLowerCase();
    const group = groups.get(key) ?? { name, entries: [] };
    group.entries.push(entry);
    groups.set(key, group);
  }
  const rows = [...groups].map(([key, group]) => {
    const { moneyIn, moneyOut } = sumCash(group.entries);
    return {
      key,
      name: group.name,
      count: group.entries.length,
      amount: direction === "in" ? moneyIn : moneyOut,
    };
  });
  rows.sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
  if (rows.length <= limit) return rows;

  const rest = rows.slice(limit - 1);
  return [
    ...rows.slice(0, limit - 1),
    {
      key: "\0others",
      name: `${rest.length} others`,
      count: rest.reduce((sum, row) => sum + row.count, 0),
      amount: rest.reduce((sum, row) => sum + row.amount, 0),
    },
  ];
}
