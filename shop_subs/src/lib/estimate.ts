import type { Labor, Part, Sub_estimate } from "@/types";

const estimateTypeLabels: Record<string, string> = {
  estimate: "Estimate",
  repair_order: "Repair order",
};

// "Repair order" for "repair_order"; unknown types are shown as stored.
export function estimateTypeLabel(type: string): string {
  return estimateTypeLabels[type] ?? type;
}

export type JobSummary = { id: number; work: string[]; parts: string[] };

// Imported repair orders name their only job after the estimate, which says
// nothing about the work.
const placeholderJobName = /^work order for estimate \d+$/i;

// What a job was, in words: its name and labor, then the parts and oil. Blank
// descriptions and repeats are left out, as a part often has its labor's name.
export function summarizeJob(
  sub: Sub_estimate,
  labor: Labor[],
  parts: Part[],
  oil: Part[],
): JobSummary {
  const seen = new Set<string>();
  const unique = (texts: (string | null | undefined)[]) =>
    texts.flatMap((text) => {
      const trimmed = text?.trim();
      const key = trimmed?.toLowerCase();
      if (!trimmed || !key || seen.has(key)) return [];
      seen.add(key);
      return [trimmed];
    });
  const name =
    placeholderJobName.test(sub.description?.trim() ?? "") ?
      null
    : sub.description;
  return {
    id: sub.id,
    work: unique([name, ...labor.map(({ description }) => description)]),
    parts: unique([...parts, ...oil].map(({ description }) => description)),
  };
}

// Imported estimates carry empty rows: no description, no quantity, no price.
// A part number keeps a row, unless it's the import's "Unknown".
export function isBlankPart(part: Part): boolean {
  const named = [part.description, part.manufacturer, part.part_number].some(
    (text) => text?.trim() && !/^unknown$/i.test(text.trim()),
  );
  return !named && !Number(part.quantity) && !Number(part.price);
}

export function isBlankLabor(labor: Labor): boolean {
  return (
    !labor.description?.trim() && !Number(labor.hours) && !Number(labor.price)
  );
}
