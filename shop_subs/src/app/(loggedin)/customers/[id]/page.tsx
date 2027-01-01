import type { Metadata } from "next";
import { RememberOpened } from "@/components/recent-records";
import {
  getCustomerById,
  getCustomerPhones,
  getCustomerEmails,
  getCustomerAddresses,
  getCustomerCars,
  getCustomerEstimates,
  getCustomerTotals,
} from "@/actions/customer";
import type { Customer, Phone, Email, Address, Car } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ContactCard from "@/app/(loggedin)/ui/contact-card";
import CustomerHeader from "@/app/(loggedin)/ui/customer-header";
import CustomerVehicles from "@/app/(loggedin)/ui/customer-vehicles";
import {
  RecentWork,
  YearTotals,
} from "@/app/(loggedin)/ui/customer-history";
import { shopToday } from "@/lib/income";
import { recordOrNotFound } from "@/lib/record-or-not-found";
import { addDays, format, parseISO, subYears } from "date-fns";

// The page itself reports a record that can't be loaded.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  const customer: Customer | null = await getCustomerById(id).catch(() => null);
  const name =
    customer && `${customer.first_name} ${customer.last_name}`.trim();
  return { title: name || "Customer" };
}

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customerId = Number(id);
  const customerPromise = getCustomerById(customerId);
  const phonesPromise: Promise<Phone[]> = getCustomerPhones(customerId);
  const emailsPromise: Promise<Email[]> = getCustomerEmails(customerId);
  const addressesPromise: Promise<Address[]> = getCustomerAddresses(customerId);
  const carsPromise: Promise<Car[]> = getCustomerCars(customerId);

  // The last 12 months, up to and including today.
  const today = shopToday();
  const yearBegin = format(
    addDays(subYears(parseISO(today), 1), 1),
    "yyyy-MM-dd",
  );
  const estimatesPromise = getCustomerEstimates(customerId);
  const totalsPromise = getCustomerTotals(customerId, yearBegin, today);

  const customer = await recordOrNotFound(customerPromise, [
    phonesPromise,
    emailsPromise,
    addressesPromise,
    carsPromise,
  ]);
  const [phones, emails, addresses, cars, estimates, totals] = await Promise.all([
    phonesPromise,
    emailsPromise,
    addressesPromise,
    carsPromise,
    estimatesPromise,
    totalsPromise,
  ]);

  return (
    <section className='space-y-6'>
      <RememberOpened kind='customers' id={customer.id} />
      <CustomerHeader
        customer={customer}
        phones={phones}
        vehicleCount={cars.length}
      />
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6'>
        <div className='grid min-w-0 gap-4 lg:gap-6'>
          <RecentWork estimates={estimates} cars={cars} />
          <CustomerVehicles cars={cars} customerId={customer.id} />
        </div>
        <aside className='grid min-w-0 gap-4 lg:sticky lg:top-6'>
          <ContactCard
            customerId={customer.id}
            phones={phones}
            emails={emails}
            addresses={addresses}
          />
          {customer.notes?.trim() && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className='whitespace-pre-wrap'>{customer.notes}</p>
              </CardContent>
            </Card>
          )}
          <YearTotals totals={totals} cars={cars} begin={yearBegin} />
        </aside>
      </div>
    </section>
  );
}
