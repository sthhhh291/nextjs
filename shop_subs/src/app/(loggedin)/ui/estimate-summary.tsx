import { CopyButton } from "@/components/copy-button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { vehicleTitle } from "@/lib/vehicle";
import type { Car, Customer, Email, Estimate, Phone, Totals } from "@/types";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

function Amount({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex items-baseline justify-between gap-3'>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='tabular-nums'>{value}</dd>
    </div>
  );
}

export function TotalsCard({
  totals,
  hours,
  className,
}: {
  totals: Totals;
  hours: number;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardContent className='space-y-3'>
        <div>
          <p className='text-sm text-muted-foreground'>Total</p>
          <p className='text-3xl font-semibold tabular-nums'>
            {formatCurrency(totals?.grand_total)}
          </p>
        </div>
        <dl className='space-y-1'>
          <Amount label='Labor' value={formatCurrency(totals?.labor_total)} />
          <Amount label='Parts' value={formatCurrency(totals?.parts_total)} />
          <Amount label='Oil' value={formatCurrency(totals?.oil_total)} />
          <Amount label='Shop fees' value={formatCurrency(totals?.shop_fees)} />
          <Amount label='Tax' value={formatCurrency(totals?.tax)} />
        </dl>
        <dl className='space-y-1 border-t pt-3'>
          <Amount label='Margin' value={formatCurrency(totals?.margin)} />
          <Amount
            label='Margin per hour'
            // Older repair orders have no hours, so there is nothing to divide by.
            value={hours > 0 ? formatCurrency(totals?.margin / hours) : "—"}
          />
        </dl>
      </CardContent>
    </Card>
  );
}

function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className='flex items-center justify-between gap-2 font-medium underline-offset-4 hover:underline'>
      <span className='min-w-0 wrap-break-word'>{children}</span>
      <ChevronRight
        aria-hidden='true'
        className='size-4 shrink-0 text-muted-foreground'
      />
    </Link>
  );
}

// The customer, with numbers and addresses that call or email when pressed.
// Everything is edited on the customer's own page.
export function CustomerSummary({
  customer,
  phones,
  emails,
  className,
}: {
  customer: Customer;
  phones: Phone[];
  emails: Email[];
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardContent className='space-y-1.5'>
        <CardLink href={`/customers/${customer.id}`}>
          {customer.first_name} {customer.last_name}
        </CardLink>
        {phones.map((phone) => (
          <p key={phone.id} className='text-muted-foreground'>
            <a
              href={`tel:${phone.number}`}
              className='underline-offset-4 hover:underline'>
              {phone.number}
            </a>{" "}
            <span className='text-xs'>{phone.type}</span>
          </p>
        ))}
        {emails.map((email) => (
          <p key={email.id} className='break-all text-muted-foreground'>
            <a
              href={`mailto:${email.address}`}
              className='underline-offset-4 hover:underline'>
              {email.address}
            </a>
          </p>
        ))}
        {phones.length + emails.length === 0 && (
          <p className='text-muted-foreground'>No phone or email</p>
        )}
        {customer.notes?.trim() && (
          <p className='border-t pt-2 whitespace-pre-wrap'>{customer.notes}</p>
        )}
      </CardContent>
    </Card>
  );
}

// The vehicle. Blank details are left out; it's edited on its own page, where
// `isCurrentPage` shows a plain title instead of a link to itself.
export function VehicleSummary({
  car,
  mileage,
  isCurrentPage = false,
  className,
}: {
  car: Car;
  mileage: number;
  isCurrentPage?: boolean;
  className?: string;
}) {
  const details = [
    {
      label: isCurrentPage ? "Last mileage" : "Mileage",
      value: mileage > 0 ? mileage.toLocaleString("en-US") : "",
    },
    { label: "Plate", value: car.license },
    { label: "Engine", value: car.engine },
    { label: "Color", value: car.color },
  ].filter(({ value }) => value?.trim());
  const vin = car.vin?.trim();

  return (
    <Card className={className}>
      <CardContent className='space-y-1.5'>
        {isCurrentPage ?
          <h2 className='font-medium'>Vehicle</h2>
        : <CardLink href={`/cars/${car.id}`}>{vehicleTitle(car)}</CardLink>}
        {details.length > 0 && (
          <dl className='space-y-1'>
            {details.map(({ label, value }) => (
              <Amount key={label} label={label} value={value} />
            ))}
          </dl>
        )}
        {vin && (
          <div className='flex items-center justify-between gap-2'>
            <p className='min-w-0 break-all text-muted-foreground'>
              VIN <span className='text-foreground'>{vin}</span>
            </p>
            <CopyButton value={vin} label='Copy VIN' iconOnly className='shrink-0' />
          </div>
        )}
        {details.length === 0 && !vin && (
          <p className='text-muted-foreground'>No details recorded</p>
        )}
        {car.notes?.trim() && (
          <p className='border-t pt-2 whitespace-pre-wrap'>{car.notes}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function EstimateNotes({
  estimate,
  className,
}: {
  estimate: Estimate;
  className?: string;
}) {
  const notes = [
    { label: "Shop notes", text: estimate.private_notes?.trim() },
    { label: "Customer notes (printed)", text: estimate.public_notes?.trim() },
  ].filter(({ text }) => text);
  if (notes.length === 0) return null;

  return (
    <Card className={className}>
      <CardContent className='space-y-3'>
        {notes.map(({ label, text }) => (
          <div key={label} className='space-y-0.5'>
            <h2 className='font-medium'>{label}</h2>
            <p className='whitespace-pre-wrap text-muted-foreground'>{text}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
