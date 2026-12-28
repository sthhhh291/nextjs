"use client";

import type { DeleteResult } from "@/lib/api-save";
import { deleteAddress } from "@/actions/address";
import { deleteEmail } from "@/actions/email";
import { deletePhone } from "@/actions/phone";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import DialogMenu, { type DialogControl } from "@/components/dialog-menu";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Address, Email, Phone } from "@/types";
import {
  Mail,
  MapPin,
  Phone as PhoneIcon,
  Plus,
  SquarePen,
  Trash2,
} from "lucide-react";
import type { ReactNode } from "react";
import AddressForm from "./address-form";
import EmailForm from "./email-form";
import PhoneForm from "./phone-form";

const linkClass = "underline-offset-4 hover:underline";

// One phone number, email or address, with Edit and Delete in a menu.
function ContactLine({
  name,
  type,
  children,
  deleteTitle,
  edit,
  onDelete,
}: {
  /** Names the line for screen readers, e.g. the phone number. */
  name: string;
  type?: string;
  children: ReactNode;
  deleteTitle: string;
  edit: (control: DialogControl) => ReactNode;
  onDelete: () => Promise<DeleteResult>;
}) {
  return (
    <li className='flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0'>
      <div className='min-w-0'>
        <p className='wrap-anywhere'>{children}</p>
        {type && <p className='text-xs text-muted-foreground'>{type}</p>}
      </div>
      <DialogMenu
        label={`Actions for ${name}`}
        items={[
          { label: "Edit", icon: <SquarePen />, dialog: edit },
          {
            label: "Delete",
            icon: <Trash2 />,
            destructive: true,
            dialog: (control) => (
              <ConfirmDeleteButton
                control={control}
                title={deleteTitle}
                description={`"${name}" will be deleted. This can't be undone.`}
                onConfirm={onDelete}
              />
            ),
          },
        ]}
      />
    </li>
  );
}

// Every way to reach a customer. Numbers call and emails open a new message.
export default function ContactCard({
  customerId,
  phones,
  emails,
  addresses,
}: {
  customerId: number;
  phones: Phone[];
  emails: Email[];
  addresses: Address[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Contact</CardTitle>
        <CardAction>
          <DialogMenu
            label='Add contact details'
            size='sm'
            variant='outline'
            trigger={
              <>
                Add
                <Plus data-icon='inline-end' aria-hidden='true' />
              </>
            }
            items={[
              {
                label: "Phone",
                icon: <PhoneIcon />,
                dialog: (control) => (
                  <PhoneForm
                    phone={null}
                    customer_id={customerId}
                    control={control}
                  />
                ),
              },
              {
                label: "Email",
                icon: <Mail />,
                dialog: (control) => (
                  <EmailForm
                    email={null}
                    customer_id={customerId}
                    control={control}
                  />
                ),
              },
              {
                label: "Address",
                icon: <MapPin />,
                dialog: (control) => (
                  <AddressForm
                    address={null}
                    customer_id={customerId}
                    control={control}
                  />
                ),
              },
            ]}
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        {phones.length + emails.length + addresses.length === 0 && (
          <p className='text-muted-foreground'>No contact details yet.</p>
        )}
        <ul className='divide-y'>
          {phones.map((phone) => (
            <ContactLine
              key={`phone-${phone.id}`}
              name={phone.number}
              type={phone.type}
              deleteTitle='Delete this phone number?'
              edit={(control) => (
                <PhoneForm
                  phone={phone}
                  customer_id={customerId}
                  control={control}
                />
              )}
              onDelete={() => deletePhone(phone.id, customerId)}>
              <a href={`tel:${phone.number}`} className={linkClass}>
                {phone.number}
              </a>
            </ContactLine>
          ))}
          {emails.map((email) => (
            <ContactLine
              key={`email-${email.id}`}
              name={email.address}
              type={email.type}
              deleteTitle='Delete this email address?'
              edit={(control) => (
                <EmailForm
                  email={email}
                  customer_id={customerId}
                  control={control}
                />
              )}
              onDelete={() => deleteEmail(email.id, customerId)}>
              <a href={`mailto:${email.address}`} className={linkClass}>
                {email.address}
              </a>
            </ContactLine>
          ))}
          {addresses.map((address) => {
            const region = [address.state, address.zip_code]
              .filter(Boolean)
              .join(" ");
            const text = [address.street, address.city, region]
              .filter(Boolean)
              .join(", ");
            return (
              <ContactLine
                key={`address-${address.id}`}
                name={text}
                deleteTitle='Delete this address?'
                edit={(control) => (
                  <AddressForm
                    address={address}
                    customer_id={customerId}
                    control={control}
                  />
                )}
                onDelete={() => deleteAddress(address.id, customerId)}>
                {text}
              </ContactLine>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
