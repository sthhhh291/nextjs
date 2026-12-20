"use client";

import { logout } from "@/actions/auth";
import { NavLink } from "@/components/nav-link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { LogOut, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

type NavItem = { href: string; label: string };

// Menu button for phones. It slides the site's links in from the left; picking
// one closes the menu.
export default function MobileNav({
  links,
  adminLinks,
  username,
}: {
  links: NavItem[];
  /** Shown as a separate group; empty for users who aren't admins. */
  adminLinks: NavItem[];
  username?: string;
}) {
  const [open, setOpen] = useState(false);

  // The full navbar takes over at the md breakpoint, for example when a phone is
  // turned sideways. Close the menu then, or it would block the page unseen.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)");
    const closeIfWide = () => {
      if (wide.matches) setOpen(false);
    };
    wide.addEventListener("change", closeIfWide);
    return () => wide.removeEventListener("change", closeIfWide);
  }, []);

  const renderLinks = (items: NavItem[]) =>
    items.map((link) => (
      <li key={link.href}>
        <NavLink
          href={link.href}
          exact={link.href === "/"}
          onClick={() => setOpen(false)}
          className='px-3 py-2.5 text-base'>
          {link.label}
        </NavLink>
      </li>
    ));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-lg'
            aria-label='Open menu'
          />
        }>
        <Menu aria-hidden='true' className='size-5' />
      </DialogTrigger>
      <DialogPortal>
        <DialogOverlay className='duration-200 md:hidden' />
        <DialogPrimitive.Popup className='fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r bg-card text-card-foreground duration-200 outline-none data-closed:animate-out data-closed:slide-out-to-left data-open:animate-in data-open:slide-in-from-left motion-reduce:animate-none md:hidden'>
          <div className='flex items-center justify-between gap-2 border-b px-4 py-2.5'>
            <DialogTitle>Menu</DialogTitle>
            <DialogClose
              render={
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-lg'
                  aria-label='Close menu'
                />
              }>
              <X aria-hidden='true' className='size-5' />
            </DialogClose>
          </div>
          <nav
            aria-label='Main'
            className='grid min-h-0 flex-1 content-start gap-3 overflow-y-auto overscroll-contain p-3'>
            <ul className='grid gap-1'>{renderLinks(links)}</ul>
            {adminLinks.length > 0 && (
              <ul aria-label='Admin' className='grid gap-1 border-t pt-3'>
                {renderLinks(adminLinks)}
              </ul>
            )}
          </nav>
          <div className='flex items-center justify-between gap-2 border-t p-3'>
            <span className='min-w-0 truncate px-3 text-sm font-medium'>
              {username}
            </span>
            <form action={logout}>
              <Button type='submit' variant='ghost' size='lg'>
                Sign out
                <LogOut data-icon='inline-end' aria-hidden='true' />
              </Button>
            </form>
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
