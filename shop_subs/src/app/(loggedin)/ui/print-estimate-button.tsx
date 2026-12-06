'use client';

import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

export default function PrintEstimateButton(params: { estimateId: number }) {
  const estimateId = params.estimateId;

  return (
    <Button
      variant='outline'
      size='sm'
      onClick={() =>
        window.open(
          `/estimates/${estimateId}/print`,
          "_blank",
          "noopener,noreferrer",
        )
      }
    >
      Print
      <Printer data-icon='inline-end' aria-hidden='true' />
    </Button>
  )
}
