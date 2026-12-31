"use client";

import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { decodeVin, type VinDetails, type VinResult } from "@/lib/vin";
import { LoaderCircle, Search } from "lucide-react";
import { useRef, useState, useTransition } from "react";

const names: Record<keyof VinDetails, string> = {
  year: "year",
  make: "make",
  car_model: "model",
  engine: "engine",
};
const boxes = Object.keys(names) as (keyof VinDetails)[];

// The VIN box of a vehicle form, with a button that fills in the form's year,
// make, model and engine boxes. Nothing is saved until the form is.
export function VinField({
  id,
  defaultValue,
  className,
}: {
  id: string;
  defaultValue?: string;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<VinResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function decode() {
    if (isPending) return;
    startTransition(async () => {
      const found = await decodeVin(input.current?.value ?? "");
      // The dialog may have been closed in the meantime.
      const form = input.current?.form;
      if (!input.current || !form) return;
      if (found.error === null) {
        input.current.value = found.vin;
        for (const name of boxes) {
          const box = form.elements.namedItem(name);
          // Keep what's there when the VIN doesn't say.
          if (box instanceof HTMLInputElement && found.details[name]) {
            box.value = found.details[name];
          }
        }
      }
      setResult(found);
    });
  }

  return (
    <Field className={className}>
      <Label htmlFor={id}>VIN</Label>
      <div className='flex flex-col gap-2 sm:flex-row'>
        <Input
          ref={input}
          id={id}
          type='text'
          name='vin'
          placeholder='VIN...'
          autoComplete='off'
          defaultValue={defaultValue}
          readOnly={isPending}
          onChange={() => setResult(null)}
          onKeyDown={(event) => {
            // Barcode scanners press Enter after the VIN, which would
            // otherwise save the form.
            if (event.key !== "Enter") return;
            event.preventDefault();
            decode();
          }}
        />
        <Button
          type='button'
          variant='outline'
          disabled={isPending}
          onClick={decode}>
          {isPending ? "Looking up..." : "Fill in from VIN"}
          {isPending ?
            <LoaderCircle
              data-icon='inline-end'
              className='animate-spin'
              aria-hidden='true'
            />
          : <Search data-icon='inline-end' aria-hidden='true' />}
        </Button>
      </div>
      <FormError error={result?.error} />
      {result?.error === null && <Filled result={result} />}
    </Field>
  );
}

function Filled({ result }: { result: VinResult & { error: null } }) {
  const { details, suspect } = result;
  const missing = boxes.filter((name) => !details[name]);
  return (
    <div role='status' className='space-y-1 text-sm text-muted-foreground'>
      <p>
        Filled in {boxes.map((name) => details[name]).filter(Boolean).join(" ")}.
        {missing.length > 0 &&
          ` The VIN doesn't give the ${missing.map((name) => names[name]).join(" or ")}, so check that yourself.`}
      </p>
      {suspect && (
        <p className='text-destructive'>
          This VIN may have a typo: its check digit doesn&apos;t match. Compare
          it with the vehicle.
        </p>
      )}
    </div>
  );
}
