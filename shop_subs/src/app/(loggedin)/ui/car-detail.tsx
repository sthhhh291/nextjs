"use client";

import { Car } from "@/types";
import CarLine from "./car-line";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import EstimateForm from "./estimate-form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";

export default function CarDetail(params: { car: Car }) {
  const car = params.car;

  return (
    <Card className='min-w-0'>
      <CardHeader className='border-b'>
        <CardTitle>Vehicle details</CardTitle>
        <CardDescription>
          <CarLine car={car} />
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-3 pt-5'>
        <h3 className='text-sm font-semibold'>Actions</h3>
        <div className='flex flex-wrap gap-3'>
          <EstimateForm estimate={null} car_id={car.id} />
          <Button
            variant='outline'
            nativeButton={false}
            render={<Link href={`/cars/${car.id}`} />}>
            View vehicle
            <Eye data-icon='inline-end' aria-hidden='true' />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
