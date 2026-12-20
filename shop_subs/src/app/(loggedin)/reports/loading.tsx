import { LoaderCircle } from "lucide-react";

export default function ReportLoading() {
  return (
    <p
      role='status'
      className='flex items-center gap-2 py-8 text-sm text-muted-foreground'>
      <LoaderCircle aria-hidden='true' className='size-4 animate-spin' />
      Loading report…
    </p>
  );
}
