import { useState } from "react";

// React clears a form's uncontrolled fields after its action runs, even when
// the save failed. Pass this as the form's `ref` to keep what was typed. Only
// for forms in a dialog, which start fresh each time it opens.
export function keepTypedValues(form: HTMLFormElement | null) {
  if (!form) return;
  const cancel = (event: Event) => event.preventDefault();
  form.addEventListener("reset", cancel);
  return () => form.removeEventListener("reset", cancel);
}

// The error to show from a form's action state. Call `clearError` when the
// dialog opens, so an error from last time isn't shown again.
export function useDialogError<T extends { error: string | null }>(state: T) {
  const [seen, setSeen] = useState<T>();
  return {
    error: state === seen ? null : state.error,
    clearError: () => setSeen(state),
  };
}
