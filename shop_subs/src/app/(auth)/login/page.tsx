import type { Metadata } from "next";
// import Login from "../ui/login";
import Login from "@/app/(auth)/login/login";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { from } = await searchParams;
  return <Login redirectTo={typeof from === "string" ? from : undefined} />;
}
