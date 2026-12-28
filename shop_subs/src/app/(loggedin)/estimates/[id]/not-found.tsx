import { NotFoundMessage } from "@/components/not-found-message";

export default function EstimateNotFound() {
  return (
    <NotFoundMessage
      title='Estimate not found'
      href='/estimates'
      linkText='Search estimates'>
      It may have been deleted, or the link may be wrong.
    </NotFoundMessage>
  );
}
