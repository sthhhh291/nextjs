"use client";
import { FormError } from "@/components/form-error";
import { decodeVin, type VinResult } from "@/lib/vin";
import { useState, useTransition } from "react";
import { LoaderCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function VinDecoder() {
  const [vin, setVin] = useState("");
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<VinResult | null>(null);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const found = await decodeVin(vin);
      setResult(found);
    });
  }

  const found = result?.error === null ? result : null;
  const results = [
    { label: "Year", value: found?.details.year },
    { label: "Make", value: found?.details.make },
    { label: "Model", value: found?.details.car_model },
    { label: "Engine", value: found?.details.engine },
  ];

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <CardTitle>VIN decoder</CardTitle>
        <CardDescription>
          Look up a vehicle&apos;s year, make, model and engine.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-4 pt-5'>
        <form onSubmit={handleSearch} className='flex flex-col gap-2 sm:flex-row'>
          <Input
            type='text'
            name='vin'
            aria-label='VIN'
            placeholder='Enter a VIN'
            value={vin}
            onChange={(e) => setVin(e.target.value)}
          />
          <Button
            type='submit'
            className='sm:w-auto'
            disabled={isPending || !vin}>
            {isPending ? "Decoding..." : "Decode"}
            {isPending ?
              <LoaderCircle
                data-icon='inline-end'
                className='animate-spin'
                aria-hidden='true'
              />
            : <Search data-icon='inline-end' aria-hidden='true' />}
          </Button>
        </form>
        <FormError
          error={
            result?.error ??
            (found?.suspect ?
              "This VIN may have a typo: its check digit doesn't match."
            : null)
          }
        />
        <dl className='grid gap-3 text-sm sm:grid-cols-4'>
          {results.map((item) => (
            <div key={item.label}>
              <dt className='text-xs text-muted-foreground'>{item.label}</dt>
              <dd className='mt-1 font-medium'>{item.value || "—"}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
