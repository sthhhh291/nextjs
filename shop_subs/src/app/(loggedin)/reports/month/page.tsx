import { shopToday } from "@/lib/income";
import { monthsOf, parseYear, reportYears } from "@/lib/reports";
import { YearPicker } from "../report-controls";
import ReportView from "../report-view";

export default async function MonthReportPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string | string[] }>;
}) {
  const today = shopToday();
  const year = parseYear((await searchParams).year, today);
  return (
    <ReportView
      title={`${year} by month`}
      periods={monthsOf(year)}
      controls={<YearPicker year={year} years={reportYears(today)} />}
    />
  );
}
