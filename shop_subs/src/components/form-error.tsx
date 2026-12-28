import Link from "next/link";
import { SIGN_IN_AGAIN } from "@/lib/sign-in";
import { cn } from "@/lib/utils";

// Why a save or delete failed; nothing when `error` is empty. When the sign-in
// has run out, links to it in a new tab so what was typed here isn't lost.
export function FormError({
  error,
  className,
}: {
  error?: string | null;
  className?: string;
}) {
  if (!error) return null;
  return (
    <p role='alert' className={cn("text-sm text-destructive", className)}>
      {error === SIGN_IN_AGAIN ?
        <>
          You&apos;ve been signed out.{" "}
          <Link
            href='/login'
            target='_blank'
            className='font-medium underline underline-offset-4'>
            Open the sign-in page
          </Link>{" "}
          (new tab), then come back here and try again.
        </>
      : error}
    </p>
  );
}
