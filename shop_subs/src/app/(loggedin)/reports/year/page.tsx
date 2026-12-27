import type { Metadata } from "next";
import { connection } from "next/server";
import { shopToday } from "@/lib/income";
import { yearsTo } from "@/lib/reports";
import ReportView from "../report-view";

export const metadata: Metadata = { title: "Report by year" };

export default async function YearReportPage() {
  // The years shown depend on today, so never build this page ahead of time.
  await connection();
  return <ReportView title='Last 10 years' periods={yearsTo(shopToday(), 10)} />;
}
