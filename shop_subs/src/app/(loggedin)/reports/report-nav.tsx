import { NavLink } from "@/components/nav-link";

export default async function Navbar() {

  const links = [
    { href: "/reports/", label: "Custom" },
    { href: "/reports/quarter", label: "Quarter" },
    { href: "/reports/week", label: "Week" },
    { href: "/reports/month", label: "Month" },
    { href: "/reports/year", label: "Year" },
    { href: "/reports/all", label: "All results" },
    { href: "/reports/employees", label: "By employee" },
  ];
  return (
    <nav className='z-40 border-b md:sticky md:top-0 bg-card text-card-foreground'>
      <div className='mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6 lg:px-8'>
        <ul className='flex flex-wrap items-center gap-1'>
          {links.map((link) => (
            <li key={link.href}>
              <NavLink href={link.href} exact={link.href === "/reports/"}>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
