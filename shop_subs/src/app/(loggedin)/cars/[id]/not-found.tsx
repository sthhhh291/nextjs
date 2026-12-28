import { NotFoundMessage } from "@/components/not-found-message";

export default function VehicleNotFound() {
  return (
    <NotFoundMessage
      title='Vehicle not found'
      href='/cars'
      linkText='Search vehicles'>
      It may have been deleted, or the link may be wrong.
    </NotFoundMessage>
  );
}
