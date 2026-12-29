"use client";

import type { ReactNode } from "react";
import { SquarePen, Trash2 } from "lucide-react";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import DialogMenu from "@/components/dialog-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// The "⋯" menu on a row of a list: edit the record in a dialog, or delete it
// after confirming.
export default function RecordMenu({
  name,
  editTitle,
  form,
  deleteTitle,
  deleteDescription,
  deleteBlockedReason,
  onDelete,
}: {
  /** What the row is, for screen readers, e.g. "Brake pads". */
  name: string;
  editTitle: string;
  /** The edit form. It calls `close` once it has saved. */
  form: (close: () => void) => ReactNode;
  deleteTitle: string;
  deleteDescription?: ReactNode;
  /** Set when this record can't be deleted: says why. */
  deleteBlockedReason?: string;
  onDelete: () => Promise<{ success?: boolean; error?: string | null }>;
}) {
  return (
    <DialogMenu
      label={`Actions for ${name}`}
      items={[
        {
          label: "Edit",
          icon: <SquarePen />,
          dialog: (control) => (
            <Dialog open={control.open} onOpenChange={control.onOpenChange}>
              <DialogContent className='sm:max-w-lg'>
                <DialogHeader>
                  <DialogTitle>{editTitle}</DialogTitle>
                </DialogHeader>
                {form(() => control.onOpenChange(false))}
              </DialogContent>
            </Dialog>
          ),
        },
        {
          label: "Delete",
          icon: <Trash2 />,
          destructive: true,
          dialog: (control) => (
            <ConfirmDeleteButton
              control={control}
              title={deleteTitle}
              description={deleteDescription}
              blockedReason={deleteBlockedReason}
              onConfirm={onDelete}
            />
          ),
        },
      ]}
    />
  );
}
