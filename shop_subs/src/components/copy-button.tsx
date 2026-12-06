"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { Check, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type CopyButtonProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  /** Text copied to the clipboard. */
  value: string;
  /** Accessible name, e.g. "Copy VIN". */
  label?: string;
  /** Show only the icon, e.g. inside a narrow input. */
  iconOnly?: boolean;
};

function copyWithTextarea(text: string): boolean {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

// Copies `value` to the clipboard and briefly shows "Copied" on the button.
export function CopyButton({
  value,
  label = "Copy",
  iconOnly = false,
  variant = "ghost",
  size = iconOnly ? "icon-xs" : "sm",
  disabled,
  ...props
}: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch (error) {
      // The Clipboard API is missing on plain http (other than localhost)
      // and some browsers deny it; fall back to the older copy command.
      if (copyWithTextarea(value)) {
        setStatus("copied");
      } else {
        console.error("Unable to copy to clipboard:", error);
        setStatus("failed");
      }
    }
  }

  const text =
    status === "copied" ? "Copied"
    : status === "failed" ? "Failed"
    : "Copy";
  const Icon =
    status === "copied" ? Check
    : status === "failed" ? X
    : Copy;

  return (
    <>
      <Button
        type='button'
        variant={variant}
        size={size}
        aria-label={status === "idle" ? label : text}
        title={iconOnly ? label : undefined}
        disabled={disabled || !value}
        onClick={handleCopy}
        {...props}>
        {!iconOnly && text}
        <Icon data-icon={iconOnly ? undefined : "inline-end"} aria-hidden='true' />
      </Button>
      <span role='status' className='sr-only'>
        {status === "copied" ? "Copied to clipboard"
        : status === "failed" ? "Copy failed"
        : ""}
      </span>
    </>
  );
}
