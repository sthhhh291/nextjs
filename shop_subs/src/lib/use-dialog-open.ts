import { useState } from "react";
import type { DialogControl } from "@/components/dialog-menu";

// Open state for a dialog that either has its own trigger button, or is
// opened by a parent (such as DialogMenu) that passes `control`.
export function useDialogOpen(control?: DialogControl) {
  const [ownOpen, setOwnOpen] = useState(false);
  return [control?.open ?? ownOpen, control?.onOpenChange ?? setOwnOpen] as const;
}
