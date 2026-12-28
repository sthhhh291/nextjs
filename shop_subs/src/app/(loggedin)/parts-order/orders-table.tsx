"use client";

import { CopyButton } from "@/components/copy-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import type { PartsOrder } from "@/types";
import { useState } from "react";
import OrderMenu from "./order-menu";

const squash = (text: string) => text.replace(/[^a-z0-9]/g, "");

// Every word typed has to appear somewhere in the order. Part numbers also
// match without their dashes and spaces: "dp1001" finds "DP-1001".
function matchesOrder(order: PartsOrder, query: string) {
  const text = [order.description, order.mfr_no, order.part_no]
    .join(" ")
    .toLowerCase();
  const numbers = [order.mfr_no, order.part_no].map((number) =>
    squash((number ?? "").toLowerCase()),
  );
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => {
      const plain = squash(word);
      return (
        text.includes(word) ||
        (plain !== "" && numbers.some((number) => number.includes(plain)))
      );
    });
}

function PartNumber({ value }: { value: string }) {
  return (
    <span className='inline-flex items-center gap-1'>
      {value}
      <CopyButton value={value} label={`Copy part number ${value}`} iconOnly />
    </span>
  );
}

export default function OrdersTable({ orders }: { orders: PartsOrder[] }) {
  const [query, setQuery] = useState("");
  const shown = orders.filter((order) => matchesOrder(order, query));
  const total = `${orders.length} ${orders.length === 1 ? "order" : "orders"}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Orders</h2>
        </CardTitle>
        <CardDescription aria-live='polite'>
          {query.trim() ? `${shown.length} of ${total}` : total}
        </CardDescription>
      </CardHeader>
      <CardContent className='grid gap-3'>
        {orders.length === 0 ?
          <p className='text-sm text-muted-foreground'>No parts orders yet.</p>
        : <>
            <label htmlFor='order-search' className='sr-only'>
              Search orders
            </label>
            <Input
              id='order-search'
              type='search'
              autoComplete='off'
              placeholder='Search by description or number...'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {shown.length === 0 ?
              <p className='text-sm text-muted-foreground'>
                No orders match &ldquo;{query.trim()}&rdquo;.
              </p>
            : <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead className='hidden md:table-cell'>
                      Manufacturer number
                    </TableHead>
                    <TableHead className='hidden md:table-cell'>
                      Part number
                    </TableHead>
                    <TableHead className='text-right'>Price</TableHead>
                    <TableHead>
                      <span className='sr-only'>Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className='whitespace-normal wrap-anywhere'>
                        <span className='font-medium'>
                          {order.description || "No description"}
                        </span>
                        <span className='block text-xs text-muted-foreground md:hidden'>
                          {order.mfr_no && (
                            <span className='block'>{order.mfr_no}</span>
                          )}
                          {order.part_no && <PartNumber value={order.part_no} />}
                        </span>
                      </TableCell>
                      <TableCell className='hidden md:table-cell'>
                        {order.mfr_no}
                      </TableCell>
                      <TableCell className='hidden md:table-cell'>
                        {order.part_no && <PartNumber value={order.part_no} />}
                      </TableCell>
                      <TableCell className='text-right font-medium tabular-nums'>
                        {formatCurrency(order.price)}
                      </TableCell>
                      <TableCell className='w-0'>
                        <OrderMenu order={order} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            }
          </>
        }
      </CardContent>
    </Card>
  );
}
