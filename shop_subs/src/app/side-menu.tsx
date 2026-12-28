"use client";

import { logout } from "@/actions/auth";
import DarkModeComponent from "@/app/(loggedin)/ui/dark-mode";
import { Button } from "@/components/ui/button";
import { saveSideMenu, type SideMenuState } from "@/lib/side-menu";
import { cn } from "@/lib/utils";
import { LogOut, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { MenuGroups } from "./menu-groups";
import { useOpenSearch } from "./quick-search";

// Tailwind's xl breakpoint: until someone picks, the menu is open on computers
// and a strip of icons on tablets.
const WIDE = "(min-width: 80rem)";

function subscribeToWidth(onChange: () => void) {
  const wide = window.matchMedia(WIDE);
  wide.addEventListener("change", onChange);
  return () => wide.removeEventListener("change", onChange);
}

// Hides words when only icons show; screen readers still get them. "auto" is
// decided in CSS so the menu is the right size before scripts run.
const label =
  "group-data-[menu=closed]/menu:sr-only max-xl:group-data-[menu=auto]/menu:sr-only";

// The menu down the left side, for tablets and computers. Phones use MobileNav.
export default function SideMenu({
  isAdmin,
  username,
  initialState,
}: {
  isAdmin: boolean;
  username?: string;
  initialState: SideMenuState;
}) {
  const [state, setState] = useState(initialState);
  const openSearch = useOpenSearch();
  const isWide = useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
  const isOpen = state === "auto" ? isWide : state === "open";
  const toggleLabel = isOpen ? "Collapse menu" : "Expand menu";

  function toggle() {
    const next = isOpen ? "closed" : "open";
    setState(next);
    saveSideMenu(next);
  }

  return (
    <div
      data-menu={state}
      className='group/menu sticky top-0 z-40 hidden h-dvh w-56 shrink-0 flex-col overflow-hidden border-r bg-card text-card-foreground transition-[width] duration-200 data-[menu=closed]:w-15 max-xl:data-[menu=auto]:w-15 motion-reduce:transition-none md:flex print:hidden'>
      <div className='flex items-center gap-2 border-b px-3 py-2.5'>
        <span
          className={cn(
            "min-w-0 flex-1 truncate pl-2.5 font-semibold",
            label,
          )}>
          Chuck&apos;s Car Care
        </span>
        <Button
          type='button'
          variant='ghost'
          size='icon-lg'
          aria-expanded={isOpen}
          aria-controls='side-menu-links'
          aria-label={toggleLabel}
          title={toggleLabel}
          onClick={toggle}>
          {isOpen ?
            <PanelLeftClose aria-hidden='true' className='size-5' />
          : <PanelLeftOpen aria-hidden='true' className='size-5' />}
        </Button>
      </div>
      <div className='px-3 pt-3'>
        <Button
          type='button'
          variant='outline'
          title={isOpen ? undefined : "Search (Ctrl+K)"}
          aria-keyshortcuts='Control+K'
          onClick={openSearch}
          className='h-9 w-full justify-start gap-3 px-2 font-normal text-muted-foreground'>
          <Search aria-hidden='true' className='size-4.5 shrink-0' />
          <span className={cn("flex-1 text-left", label)}>Search</span>
          <kbd
            aria-hidden='true'
            className='font-sans text-xs group-data-[menu=closed]/menu:hidden max-xl:group-data-[menu=auto]/menu:hidden'>
            Ctrl K
          </kbd>
        </Button>
      </div>
      <nav
        id='side-menu-links'
        aria-label='Main'
        className='grid min-h-0 flex-1 content-start gap-3 overflow-x-hidden overflow-y-auto overscroll-contain p-3'>
        <MenuGroups
          isAdmin={isAdmin}
          collapsed={!isOpen}
          labelClassName={label}
          linkClassName='px-2 py-2'
        />
      </nav>
      <div className='flex flex-wrap items-center gap-1 border-t p-3'>
        {username && (
          <span
            className={cn(
              "min-w-0 flex-1 truncate pl-2 text-sm font-medium",
              label,
            )}>
            {username}
          </span>
        )}
        <DarkModeComponent />
        <form action={logout}>
          <Button
            type='submit'
            variant='ghost'
            size='icon'
            aria-label='Sign out'
            title='Sign out'>
            <LogOut aria-hidden='true' className='size-4.5' />
          </Button>
        </form>
      </div>
    </div>
  );
}
