"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import EmailForm from "./email-form";
import { Email } from "@/types";
import { deleteEmail } from "@/actions/email";

export default function EmailLine(params: { email: Email }) {
  const email = params.email;
  const customer_id = email.customer_id as number;
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm'>
      <p className='min-w-0 flex-1'>
        {email.address} {email.type}
      </p>
      <div className='flex items-center gap-1'>
        <EmailForm email={email} customer_id={customer_id} />
        <ConfirmDeleteButton
          size='sm'
          aria-label='Delete email'
          title='Delete this email address?'
          onConfirm={() => deleteEmail(email.id, customer_id)}
        />
      </div>
    </div>
  );
}
