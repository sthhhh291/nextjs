"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = ComponentProps<typeof Button> & {
  /**
   * Lucide icon element shown after the label, e.g. `<Save />` or `<Plus />`.
   * Pass an element, not the component itself, so this also works when the
   * parent is a server component.
   */
  icon: ReactNode;
  /** Label shown while the form is submitting. */
  pendingLabel?: string;
};

// Submit button for forms that use a server action: shows a spinner and
// disables itself while the form is submitting.
export function SubmitButton({
  icon,
  pendingLabel = "Saving...",
  children,
  disabled,
  ...props
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button type='submit' disabled={pending || disabled} {...props}>
      {pending ? pendingLabel : children}
      <span data-icon='inline-end' aria-hidden='true' className='contents'>
        {pending ? <LoaderCircle className='animate-spin' /> : icon}
      </span>
    </Button>
  );
}
