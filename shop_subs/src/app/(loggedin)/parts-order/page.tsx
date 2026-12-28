import type { Metadata } from "next";
import { getPartsOrder } from "@/actions/parts-order";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import OrderForm from "./order-form";
import OrdersTable from "./orders-table";

export const metadata: Metadata = { title: "Parts orders" };

export default async function PartsOrdersPage() {
  // Newest first, so an order just added is at the top.
  const orders = (await getPartsOrder()).sort((a, b) => b.id - a.id);
  return (
    <section className='grid gap-6'>
      <header className='grid gap-1'>
        <h1 className='text-2xl font-semibold'>Parts orders</h1>
        <p className='text-sm text-muted-foreground'>
          Add parts to order and look up past ones.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Add order</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <OrderForm />
        </CardContent>
      </Card>
      <OrdersTable orders={orders} />
    </section>
  );
}
