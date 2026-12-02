"use client";

import { Calendar } from "@/components/ui/calendar";
import { useState, useEffect } from "react";
import { getTotalsByRange } from "@/actions/totals";
import type { Totals } from "@/types";
import type { DateRange } from "react-day-picker";
import ReportTable from "./report-table";
export default function Report() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [totals, setTotals] = useState<Totals | null>(null);
  useEffect(() => {
    if (dateRange?.from && dateRange.to) {
      console.log("Selected date range:", dateRange);
      // Call the getTotalsByRange function with the selected date range
      getTotalsByRange(dateRange.from.toISOString(), dateRange.to.toISOString())
        .then((totals) => {
          console.log("Totals for the selected range:", totals);
          setTotals(totals);
        })
        .catch((error) => {
          console.error("Error fetching totals:", error);
        });
    }
  }, [dateRange]);

  return (
    <div className='p-4 flex flex-row items-start mx-6'>
      <div>
        <h1 className='text-2xl font-bold mb-4'>Report</h1>
        <Calendar
          mode='range'
          selected={dateRange}
          onSelect={setDateRange}
          captionLayout='dropdown'
        />
      </div>
      <div>
        {dateRange?.from && dateRange.to && (
          <div className='mt-4'>
            <ReportTable
              totals={totals}
              dateRange={{ from: dateRange.from, to: dateRange.to }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
