const estimateTypeLabels: Record<string, string> = {
  estimate: "Estimate",
  repair_order: "Repair order",
};

// "Repair order" for "repair_order"; unknown types are shown as stored.
export function estimateTypeLabel(type: string): string {
  return estimateTypeLabels[type] ?? type;
}
