export { cn } from "cn"
import { parseISO } from "date-fns"

export function formatCurrency(
  value: number | null | undefined,
  currency: string = "USD",
): string {
  // if value is missing or NaN, return $0.00
  if (value == null || isNaN(value)) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(0)
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(value)
}   

export function formatDate(date: Date, locale: string = "en-US"): string {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date)
}
// Estimate dates come from the API as timestamps, stored either at UTC
// midnight ("2026-12-14T00:00:00Z") or at US local midnight
// ("2025-12-08T06:00:00Z"). Both mean the calendar day in the first 10
// characters, so read that day as a local date. `new Date(value)` would show
// the UTC-midnight ones a day early in US time zones.
export function parseDay(value: string): Date {
  return parseISO(value.slice(0, 10))
}
