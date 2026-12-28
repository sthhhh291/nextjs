import { NotFoundMessage } from "@/components/not-found-message";

export default function CustomerNotFound() {
  return (
    <NotFoundMessage
      title='Customer not found'
      href='/customers'
      linkText='Search customers'>
      It may have been deleted, or the link may be wrong.
    </NotFoundMessage>
  );
}
