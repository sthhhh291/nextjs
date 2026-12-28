"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { searchHref } from "@/lib/search-params";

// Boxes and paging for a search kept in the page's address. `terms` are the
// ones the results on screen are for; `typed` is what the boxes hold now.
export function useSearchAddress<Terms extends Record<string, string>>(
  path: string,
  terms: Terms,
) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [typed, setTyped] = useState(terms);
  // Going back or forward changes the search, so refill the boxes to match.
  const [shown, setShown] = useState(terms);
  if (Object.keys(terms).some((name) => terms[name] !== shown[name])) {
    setShown(terms);
    setTyped(terms);
  }

  const go = (next: Record<string, string>, page: number) =>
    startTransition(() => {
      const href = searchHref(path, next, page);
      // The same search again, such as retrying after an error.
      if (href === `${window.location.pathname}${window.location.search}`) {
        router.refresh();
      } else {
        router.push(href);
      }
    });

  return {
    isPending,
    typed,
    type: (name: keyof Terms, value: string) =>
      setTyped((now) => ({ ...now, [name]: value })),
    search: () =>
      go(
        Object.fromEntries(
          Object.entries(typed).map(([name, value]) => [name, value.trim()]),
        ),
        1,
      ),
    goToPage: (page: number) => go(terms, page),
  };
}
