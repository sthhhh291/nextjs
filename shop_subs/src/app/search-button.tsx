"use client";

import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { useOpenSearch } from "./quick-search";

// Opens the search box from the phone's top bar.
export default function SearchButton() {
  return (
    <Button
      type='button'
      variant='ghost'
      size='icon-lg'
      aria-label='Search'
      onClick={useOpenSearch()}>
      <Search aria-hidden='true' className='size-5' />
    </Button>
  );
}
