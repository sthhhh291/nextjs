import { getCarById, getEstimatesByCarId } from "@/actions/car";
import {
  getCustomerById,
  getCustomerPhones,
  getCustomerEmails,
  getCustomerAddresses,
} from "@/actions/customer";
import type { Customer, Car, Estimate, Phone, Email, Address } from "@/types";
import CustomerDetail from "../../ui/customer-detail";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import CarDetail from "@/app/(loggedin)/ui/car-detail";
import Link from "next/link";
import { formatDate, parseDay } from "@/lib/utils";
import { notFound } from "next/navigation";

export default async function CustomerPage({
  params,
}: {
  params: { id: string };
}) {
  const carId = Number((await params).id);
  const carPromise: Promise<Car> = getCarById(carId);
  const estimatesPromise: Promise<Estimate[]> = getEstimatesByCarId(carId);
  const [car, estimates] = await Promise.all([carPromise, estimatesPromise]);
  if (!car) {
    return notFound();
  }
  const customerPromise: Promise<Customer> = getCustomerById(car.customer_id);
  const customer = await customerPromise;
  const phonesPromise: Promise<Phone[]> = getCustomerPhones(customer.id);
  const emailsPromise: Promise<Email[]> = getCustomerEmails(customer.id);
  const addressesPromise: Promise<Address[]> = getCustomerAddresses(
    customer.id,
  );
  const [phones, emails, addresses] = await Promise.all([
    phonesPromise,
    emailsPromise,
    addressesPromise,
  ]);

  return (
    <section className='space-y-6'>
      <header className='space-y-1'>
        <h1 className='text-2xl font-semibold'>Vehicle details</h1>
        <p className='text-sm text-muted-foreground'>
          Vehicle and owner information, with related estimates.
        </p>
      </header>
      <div className='grid min-w-0 gap-6 lg:grid-cols-2'>
        <CustomerDetail
          customer={customer}
          phones={phones}
          emails={emails}
          addresses={addresses}
        />
        <CarDetail car={car} />
        <Card className='lg:col-span-2'>
          <CardHeader>
            <CardTitle>Estimates</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-2 sm:grid-cols-2 lg:grid-cols-3'>
            {estimates &&
              estimates.map((estimate) => (
                <Button
                  key={estimate.id}
                  variant='outline'
                  className='h-auto items-start justify-between gap-3 py-2 text-left'
                  nativeButton={false}
                  render={<Link href={`/estimates/${estimate.id}`} />}>
                  <span className='grid min-w-0 gap-0.5'>
                    <span>{formatDate(parseDay(estimate.date))}</span>
                    <span className='text-xs font-normal text-muted-foreground'>
                      {estimate.estimate_type === "repair_order" ?
                        "Repair order"
                      : "Estimate"}
                      {` · ${estimate.hours} h · #${estimate.id}`}
                    </span>
                    {estimate.private_notes?.trim() && (
                      <span className='line-clamp-2 text-xs font-normal whitespace-pre-wrap'>
                        {estimate.private_notes}
                      </span>
                    )}
                  </span>
                  <ChevronRight data-icon='inline-end' aria-hidden='true' />
                </Button>
              ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
