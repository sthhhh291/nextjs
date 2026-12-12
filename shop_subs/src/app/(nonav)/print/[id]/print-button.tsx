"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PrintButton() {
  return (
    <Button onClick={() => window.print()}>
      Print
      <Printer data-icon='inline-end' aria-hidden='true' />
    </Button>
  );
}
