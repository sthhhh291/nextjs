import { logout } from "@/actions/auth";
import DarkModeComponent from "@/app/(loggedin)/ui/dark-mode";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { NavLink } from "@/components/nav-link";
import MobileNav from "./mobile-nav";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdminCookieValid } from "@/lib/admin-cookie";

export default async function Navbar() {
  const cookieStore = await cookies();
  const username = cookieStore.get("username")?.value;
  const isAdmin = isAdminCookieValid(
    cookieStore.get("access_token")?.value,
    cookieStore.get(ADMIN_COOKIE)?.value,
  );

  const protected_links = [
    { href: "/", label: "Home" },
    { href: "/customers", label: "Customers" },
    { href: "/cars", label: "Cars" },
    { href: "/estimates", label: "Estimates" },
    { href: "/schedule", label: "Schedule" },
    { href: "/parts-order", label: "Parts Order" },
  ];

  const admin_links = [
    { href: "/users", label: "Users" },
    { href: "/admin", label: "Admin" },
    { href: "/income", label: "Income" },
    { href: "/employees", label: "Employees" },
    { href: "/markups", label: "Markup" },
    { href: "/reports", label: "Reports" },
  ];
  return (
    <nav className='sticky top-0 z-40 border-b bg-card text-card-foreground'>
      <div className='mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2 sm:px-6 md:py-3 lg:px-8'>
        {/* Phones get a slide-out menu instead of the row of links. */}
        <div className='flex items-center gap-2 md:hidden'>
          <MobileNav
            links={protected_links}
            adminLinks={isAdmin ? admin_links : []}
            username={username}
          />
          <span className='font-medium'>Chuck&apos;s Car Care</span>
        </div>
        <ul className='hidden flex-wrap items-center gap-1 md:flex'>
          {protected_links.map((link) => (
            <li key={link.href}>
              <NavLink href={link.href} exact={link.href === "/"}>
                {link.label}
              </NavLink>
            </li>
          ))}
          {isAdmin &&
            admin_links.map((link) => (
              <li key={link.href}>
                <NavLink href={link.href}>{link.label}</NavLink>
              </li>
            ))}
          <li>
            <form action={logout}>
              <Button
                type='submit'
                variant='ghost'
                className='text-muted-foreground'>
                Sign out
                <LogOut data-icon='inline-end' aria-hidden='true' />
              </Button>
            </form>
          </li>
        </ul>
        <div className='ml-auto flex items-center gap-3'>
          <DarkModeComponent />
          {username && (
            <span className='hidden text-sm font-medium md:inline'>
              {username}
            </span>
          )}
        </div>
      </div>
    </nav>
  );
}
