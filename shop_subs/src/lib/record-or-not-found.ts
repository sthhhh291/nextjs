import { notFound } from "next/navigation";

// The page's main record, or the "not found" page when it doesn't exist.
// `others` are requests already under way for the same page: they usually fail
// too when the record is missing, and those failures mustn't hide the reason.
export async function recordOrNotFound<T>(
  record: Promise<T | null>,
  others: Promise<unknown>[] = [],
): Promise<T> {
  for (const other of others) other.catch(() => {});
  return (await record) ?? notFound();
}

// A record another one points to, such as an estimate's vehicle. The page's
// own record exists, so a missing one is an error, not "not found".
export async function linkedRecord<T>(
  record: Promise<T | null>,
  name: string,
): Promise<T> {
  const found = await record;
  if (!found) throw new Error(`The linked ${name} is missing`);
  return found;
}
