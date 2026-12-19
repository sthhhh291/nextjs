import { addMonths, format, parseISO } from "date-fns";
import type { Income } from "@/types";

// Entries are stored in one list; the sign of the amount is the direction.

// The shop's own calendar day. The server may run in UTC, where the evening
// in Illinois is already tomorrow (or next month).
export function shopToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function isMonthParam(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function shiftMonth(month: string, by: number): string {
  return format(addMonths(parseISO(`${month}-01`), by), "yyyy-MM");
}

// Money in, money out (as a positive number) and the difference, added up in
// whole cents.
export function sumCash(entries: Income[]) {
  let inCents = 0;
  let outCents = 0;
  for (const { amount } of entries) {
    const cents = Math.round((Number(amount) || 0) * 100);
    if (cents < 0) outCents -= cents;
    else inCents += cents;
  }
  return {
    moneyIn: inCents / 100,
    moneyOut: outCents / 100,
    net: (inCents - outCents) / 100,
  };
}

// Groups differently typed spellings ("Cash", "cash ") together.
export function paymentKey(type: string | null | undefined): string {
  return type?.trim().toLowerCase() || "other";
}

export function paymentLabel(type: string | null | undefined): string {
  const key = paymentKey(type);
  return key.charAt(0).toUpperCase() + key.slice(1);
}

const commonPaymentTypes = [
  "cash",
  "check",
  "credit card",
  "debit card",
  "bank transfer",
  "other",
];

// The usual payment types plus any others already in use.
export function paymentTypes(entries: Income[]): string[] {
  return [
    ...new Set([
      ...commonPaymentTypes,
      ...entries.map(({ payment_type }) => paymentKey(payment_type)),
    ]),
  ];
}
