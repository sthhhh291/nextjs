"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import PhoneForm from "./phone-form";
import { Phone } from "@/types";
import { deletePhone } from "@/actions/phone";

export default function PhoneLine(params: { phone: Phone }) {
  const phone = params.phone;
  const customer_id = phone.customer_id as number;
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm'>
      <p className='min-w-0 flex-1'>
        {phone.number} {phone.type}
      </p>
      <div className='flex items-center gap-1'>
        <PhoneForm phone={phone} customer_id={customer_id} />
        <ConfirmDeleteButton
          size='sm'
          aria-label='Delete phone number'
          title='Delete this phone number?'
          onConfirm={() => deletePhone(phone.id, customer_id)}
        />
      </div>
    </div>
  );
}
