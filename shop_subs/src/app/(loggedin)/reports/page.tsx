import type { Metadata } from "next";
import { shopToday } from "@/lib/income";
import { parseRange, presetRanges, splitRange } from "@/lib/reports";
import { RangePicker } from "./report-controls";
import ReportView from "./report-view";

export const metadata: Metadata = { title: "Report" };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string | string[];
    to?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const today = shopToday();
  const { from, to } = parseRange(params.from, params.to, today);
  return (
    <ReportView
      title='Report'
      periods={splitRange(from, to)}
      controls={
        <RangePicker from={from} to={to} presets={presetRanges(today)} />
      }
    />
  );
}
