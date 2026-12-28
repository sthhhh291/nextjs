import { NotFoundMessage } from "@/components/not-found-message";

// Addresses that don't exist, and printouts of a missing estimate.
export default function PageNotFound() {
  return (
    <main className='flex flex-1 items-center px-4 py-6'>
      <NotFoundMessage title='Page not found' href='/schedule' linkText='Schedule'>
        It may have been deleted, or the link may be wrong.
      </NotFoundMessage>
    </main>
  );
}
