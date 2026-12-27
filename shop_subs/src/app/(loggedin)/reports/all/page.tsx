import type { Metadata } from "next";
import { connection } from "next/server";
import { shopToday } from "@/lib/income";
import { allYears } from "@/lib/reports";
import ReportView from "../report-view";

export const metadata: Metadata = { title: "All results" };

export default async function AllReportPage() {
  // The years shown depend on today, so never build this page ahead of time.
  await connection();
  return <ReportView title='All results' periods={allYears(shopToday())} />;
}
