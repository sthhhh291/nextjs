"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type NavLinkProps = ComponentProps<typeof Link> & {
  href: string;
  /** Only highlight on an exact match, not on child pages. */
  exact?: boolean;
};

function normalize(path: string) {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

// Navbar link that highlights itself when it points at the current page
// (or, unless `exact`, a page below it, e.g. /customers/12 for /customers).
export function NavLink({ href, exact, className, ...props }: NavLinkProps) {
  const pathname = normalize(usePathname());
  const target = normalize(href);
  const isActive =
    pathname === target ||
    (!exact && target !== "/" && pathname.startsWith(`${target}/`));

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "block rounded-md px-2.5 py-1.5 text-sm transition-colors",
        isActive ?
          "bg-primary font-medium text-primary-foreground"
        : "text-muted-foreground hover:bg-hover hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}
