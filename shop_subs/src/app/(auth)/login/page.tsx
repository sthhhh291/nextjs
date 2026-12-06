// import Login from "../ui/login";
import Login from "@/app/(auth)/login/login";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { from } = await searchParams;
  return <Login redirectTo={typeof from === "string" ? from : undefined} />;
}
