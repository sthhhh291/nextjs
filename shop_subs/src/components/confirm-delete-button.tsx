"use client";

import type { ComponentProps, ReactNode } from "react";
import { useState, useTransition } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDialogOpen } from "@/lib/use-dialog-open";
import type { DialogControl } from "@/components/dialog-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type DeleteResult = { success?: boolean; error?: string | null } | void;

type ConfirmDeleteButtonProps = {
  /** Dialog heading, e.g. "Delete this phone number?". */
  title: string;
  /** What will be lost. Defaults to "This can't be undone." */
  description?: ReactNode;
  /**
   * Runs the delete. Return `{ success: false, error }` (or throw) to keep the
   * dialog open and show the error.
   */
  onConfirm: () => Promise<DeleteResult> | DeleteResult;
  /** Runs after a successful delete, e.g. to navigate away. */
  onDeleted?: () => void;
  /** Text on the trigger button. */
  label?: ReactNode;
  /** Text on the dialog's confirm button. */
  confirmLabel?: string;
  /**
   * When set, the delete isn't allowed: the dialog explains why (this text)
   * and offers only Cancel.
   */
  blockedReason?: string;
  /** Set when a menu opens this dialog; hides its own button. */
  control?: DialogControl;
} & Pick<ComponentProps<typeof Button>, "size" | "className" | "aria-label">;

// A destructive "Delete" button that asks for confirmation in a dialog
// before running `onConfirm`. Use it for every delete instead of
// window.confirm().
export function ConfirmDeleteButton({
  title,
  description = "This can't be undone.",
  onConfirm,
  onDeleted,
  label = "Delete",
  confirmLabel = "Delete",
  blockedReason,
  control,
  ...triggerProps
}: ConfirmDeleteButtonProps) {
  const [open, setOpen] = useDialogOpen(control);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await onConfirm();
        if (result && result.success === false) {
          setError(result.error || "Delete failed. Please try again.");
          return;
        }
      } catch (err) {
        console.error("Delete failed:", err);
        setError(
          err instanceof Error ? err.message : "Delete failed. Please try again.",
        );
        return;
      }
      setOpen(false);
      onDeleted?.();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return;
        setOpen(next);
        if (!next) setError(null);
      }}>
      {!control && (
        <DialogTrigger
          render={
            <Button type='button' variant='destructive' {...triggerProps} />
          }>
          {label}
          <Trash2 data-icon='inline-end' aria-hidden='true' />
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{blockedReason ?? description}</DialogDescription>
        </DialogHeader>
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose
            disabled={isPending}
            render={<Button type='button' variant='outline' />}>
            Cancel
          </DialogClose>
          {!blockedReason && (
            <Button
              type='button'
              variant='destructive'
              disabled={isPending}
              onClick={handleConfirm}>
              {isPending ? "Deleting..." : confirmLabel}
              {isPending ?
                <LoaderCircle
                  data-icon='inline-end'
                  aria-hidden='true'
                  className='animate-spin'
                />
              : <Trash2 data-icon='inline-end' aria-hidden='true' />}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
