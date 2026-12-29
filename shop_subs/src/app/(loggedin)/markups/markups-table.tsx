"use client";

import { deleteMarkup } from "@/actions/markup";
import RecordMenu from "@/components/record-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import type { Markup } from "@/types";
import MarkupForm from "../ui/markup-form";

// The markup rules from the cheapest part up, with what a part at each cost
// sells for.
export default function MarkupsTable({ markups }: { markups: Markup[] }) {
  if (markups.length === 0) {
    return (
      <p className='text-sm text-muted-foreground'>
        No rules yet. Parts are priced at cost until you add one.
      </p>
    );
  }
  const sorted = [...markups].sort((a, b) => a.amount - b.amount);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className='text-right'>Part cost</TableHead>
          <TableHead className='text-right'>Markup</TableHead>
          <TableHead className='text-right'>Sells for</TableHead>
          <TableHead>
            <span className='sr-only'>Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((markup) => {
          const cost = formatCurrency(markup.amount);
          return (
            <TableRow key={markup.id}>
              <TableCell className='text-right font-medium tabular-nums'>
                {cost}
              </TableCell>
              <TableCell className='text-right tabular-nums'>
                × {markup.markup_factor}
              </TableCell>
              <TableCell className='text-right tabular-nums'>
                {formatCurrency(markup.amount * markup.markup_factor)}
              </TableCell>
              <TableCell className='w-0'>
                <RecordMenu
                  name={`the ${cost} rule`}
                  editTitle='Edit markup rule'
                  form={(close) => (
                    <MarkupForm markup={markup} onSaved={close} />
                  )}
                  deleteTitle={`Delete the ${cost} rule?`}
                  deleteDescription="New parts will be priced from the rules that are left. This can't be undone."
                  onDelete={() => deleteMarkup(markup.id)}
                />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
