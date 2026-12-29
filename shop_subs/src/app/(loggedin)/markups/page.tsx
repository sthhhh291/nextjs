import type { Metadata } from "next";
import { getMarkup } from "@/actions/markup";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Markup } from "@/types";
import MarkupForm from "../ui/markup-form";
import MarkupsTable from "./markups-table";

export const metadata: Metadata = { title: "Markup rules" };

export default async function MarkupsPage() {
  const markups: Markup[] = await getMarkup();
  return (
    <section className='mx-auto grid max-w-5xl gap-6'>
      <header className='grid gap-1'>
        <h1 className='text-2xl font-semibold'>Markup rules</h1>
        <p className='text-sm text-muted-foreground'>
          How a part&apos;s cost becomes its price.
        </p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Rules</h2>
          </CardTitle>
          <CardDescription>
            A cost between two rules gets a markup between theirs. Costs below
            the first rule or above the last use that rule&apos;s markup.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MarkupsTable markups={markups} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Add rule</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MarkupForm markup={null} />
        </CardContent>
      </Card>
    </section>
  );
}
