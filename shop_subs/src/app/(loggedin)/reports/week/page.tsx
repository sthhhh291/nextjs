import type { Metadata } from "next";
import { shopToday } from "@/lib/income";
import { parseYear, reportYears, weeksOf } from "@/lib/reports";
import { YearPicker } from "../report-controls";
import ReportView from "../report-view";

export const metadata: Metadata = { title: "Report by week" };

export default async function WeekReportPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string | string[] }>;
}) {
  const today = shopToday();
  const year = parseYear((await searchParams).year, today);
  return (
    <ReportView
      title={`${year} by week`}
      periods={weeksOf(year)}
      controls={<YearPicker year={year} years={reportYears(today)} />}
    />
  );
}
