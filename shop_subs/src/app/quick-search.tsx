"use client";

import { FormError } from "@/components/form-error";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import type { QuickGroup } from "@/lib/quick-search";
import { cn } from "@/lib/utils";
import { LoaderCircle, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

const OpenSearch = createContext<() => void>(() => {});

/** Opens the search box, for the menus' search buttons. */
export const useOpenSearch = () => useContext(OpenSearch);

// One search box for the whole app, opened from the menus or with Ctrl+K.
export function QuickSearchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        // Another open form keeps what was typed: don't stack a search on it.
        if (!document.querySelector("[role=dialog]")) setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <OpenSearch value={() => setOpen(true)}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='top-4 flex max-h-[calc(100dvh-2rem)] translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:top-[12vh] sm:max-h-[76vh] sm:max-w-xl'>
          <DialogTitle className='sr-only'>Search</DialogTitle>
          <SearchBox onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </OpenSearch>
  );
}

type Answer = { term: string; groups: QuickGroup[]; error: string | null };

function SearchBox({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const id = useId();
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [active, setActive] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const request = useRef<AbortController | null>(null);
  // Enter was pressed before the results came.
  const enterPressed = useRef(false);

  const term = text.trim();
  const longEnough = term.length >= 2;
  const isCurrent = answer?.term === term;
  const isLoading = longEnough && !isCurrent;
  const groups = longEnough && answer && !answer.error ? answer.groups : [];
  const items = groups.flatMap((group) => group.items);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      request.current?.abort();
    },
    [],
  );

  function go(href: string) {
    onDone();
    router.push(href);
  }

  async function search(wanted: string) {
    const controller = new AbortController();
    request.current = controller;
    let next: Answer;
    try {
      const res = await fetch(
        `/api/search?${new URLSearchParams({ term: wanted })}`,
        { signal: controller.signal },
      );
      const data = await res.json();
      next = {
        term: wanted,
        groups: data.groups ?? [],
        error: data.error ?? null,
      };
    } catch {
      next = { term: wanted, groups: [], error: "Couldn't search. Try again." };
    }
    if (controller.signal.aborted) return;
    setAnswer(next);
    setActive(0);
    const found = next.groups.flatMap((group) => group.items);
    // With several matches, let the person pick.
    if (enterPressed.current && found.length === 1) go(found[0].href);
    enterPressed.current = false;
  }

  function handleChange(value: string) {
    setText(value);
    window.clearTimeout(timer.current);
    request.current?.abort();
    enterPressed.current = false;
    const wanted = value.trim();
    if (wanted.length >= 2 && (wanted !== answer?.term || answer.error)) {
      if (answer?.error) setAnswer(null);
      timer.current = window.setTimeout(() => search(wanted), 250);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + items.length) % items.length;
      setActive(next);
      document
        .getElementById(`${id}-${next}`)
        ?.scrollIntoView?.({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (isLoading) enterPressed.current = true;
      else if (items[active]) go(items[active].href);
    }
  }

  return (
    <>
      <div className='flex items-center gap-3 border-b py-1 pr-12 pl-4'>
        {isLoading ?
          <LoaderCircle
            aria-hidden='true'
            className='size-5 shrink-0 animate-spin text-muted-foreground'
          />
        : <Search
            aria-hidden='true'
            className='size-5 shrink-0 text-muted-foreground'
          />
        }
        <input
          type='text'
          role='combobox'
          aria-label='Search customers, vehicles and estimates'
          aria-expanded={items.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete='list'
          aria-activedescendant={
            items.length > 0 ? `${id}-${active}` : undefined
          }
          autoFocus
          autoComplete='off'
          spellCheck={false}
          enterKeyHint='search'
          placeholder='Name, vehicle, phone or number'
          value={text}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className='h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground'
        />
      </div>
      <div className='min-h-0 overflow-y-auto overscroll-contain p-2'>
        <p
          role='status'
          className={cn(
            "px-2 py-3 text-muted-foreground",
            items.length > 0 && "sr-only",
          )}>
          {!longEnough ?
            "Find a customer, a vehicle (model, plate, VIN or unit), a phone number or an estimate number. Mix words to narrow it down, like “police explorer 33”."
          : isLoading ?
            "Searching…"
          : answer?.error ?
            ""
          : items.length === 0 ?
            `Nothing found for “${term}”.`
          : `${items.length} ${items.length === 1 ? "result" : "results"}`}
        </p>
        {isCurrent && answer.error && (
          <div className='px-2 pb-3'>
            <FormError error={answer.error} />
          </div>
        )}
        <div
          id={`${id}-list`}
          role='listbox'
          aria-label='Results'
          className={cn("grid gap-2", isLoading && "opacity-60")}>
          {groups.map((group, groupIndex) => {
            const before = groups
              .slice(0, groupIndex)
              .reduce((sum, { items }) => sum + items.length, 0);
            return (
              <div
                key={group.name}
                role='group'
                aria-labelledby={`${id}-group-${groupIndex}`}>
                <div
                  id={`${id}-group-${groupIndex}`}
                  className='px-2 py-1 text-xs font-medium text-muted-foreground'>
                  {group.name}
                </div>
                {group.items.map((item, itemIndex) => {
                  const index = before + itemIndex;
                  return (
                    <Link
                      key={item.href}
                      id={`${id}-${index}`}
                      role='option'
                      aria-selected={index === active}
                      tabIndex={-1}
                      prefetch={false}
                      href={item.href}
                      onClick={onDone}
                      onMouseMove={() => setActive(index)}
                      className='grid rounded-md px-2 py-2 aria-selected:bg-hover'>
                      <span className='font-medium wrap-break-word'>
                        {item.title}
                      </span>
                      {item.detail && (
                        <span className='wrap-break-word text-muted-foreground'>
                          {item.detail}
                        </span>
                      )}
                    </Link>
                  );
                })}
                {group.more && (
                  <p className='px-2 py-1 text-xs text-muted-foreground'>
                    There are more. Add a word to narrow it down.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
