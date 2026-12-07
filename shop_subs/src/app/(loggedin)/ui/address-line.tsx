"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import AddressForm from "./address-form";
import { Address } from "@/types";
import { deleteAddress } from "@/actions/address";

export default function AddressLine(params: { address: Address }) {
  const address = params.address;
  const customer_id = address.customer_id as number;
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm'>
      <p className='min-w-0 flex-1'>
        {address.street}, {address.city} {address.state} {address.zip_code}
      </p>
      <div className='flex items-center gap-1'>
        <AddressForm address={address} customer_id={customer_id} />
        <ConfirmDeleteButton
          size='sm'
          aria-label='Delete address'
          title='Delete this address?'
          onConfirm={() => deleteAddress(address.id, customer_id)}
        />
      </div>
    </div>
  );
}
