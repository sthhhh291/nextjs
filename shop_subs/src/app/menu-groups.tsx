"use client";

import { NavLink } from "@/components/nav-link";
import { cn } from "@/lib/utils";
import {
  CalendarDays,
  Car,
  ChartColumn,
  FileText,
  IdCard,
  Package,
  Percent,
  Settings,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import { useId } from "react";

const groups = [
  {
    name: "Daily work",
    links: [
      { href: "/schedule", label: "Schedule", Icon: CalendarDays },
      { href: "/customers", label: "Customers", Icon: Users },
      { href: "/cars", label: "Cars", Icon: Car },
      { href: "/estimates", label: "Estimates", Icon: FileText },
      { href: "/parts-order", label: "Parts orders", Icon: Package },
    ],
  },
  {
    name: "Money",
    adminOnly: true,
    links: [
      { href: "/income", label: "Income", Icon: Wallet },
      { href: "/reports", label: "Reports", Icon: ChartColumn },
    ],
  },
  {
    name: "Shop setup",
    adminOnly: true,
    links: [
      { href: "/employees", label: "Employees", Icon: IdCard },
      { href: "/markups", label: "Markup", Icon: Percent },
      { href: "/users", label: "Users", Icon: UserCog },
      { href: "/admin", label: "Shop settings", Icon: Settings },
    ],
  },
];

// The site's links, in groups. Shared by the side menu and the phone menu.
export function MenuGroups({
  isAdmin,
  collapsed = false,
  labelClassName,
  linkClassName,
  onNavigate,
}: {
  isAdmin: boolean;
  /** Only the icons show, so each link names itself on hover. */
  collapsed?: boolean;
  /** Hides the words when the menu is collapsed. */
  labelClassName?: string;
  linkClassName?: string;
  onNavigate?: () => void;
}) {
  const id = useId();
  return groups
    .filter((group) => isAdmin || !group.adminOnly)
    .map((group, index) => (
      <div
        key={group.name}
        className={cn("grid gap-1", index > 0 && "border-t pt-3")}>
        <h2
          id={`${id}-${index}`}
          className={cn(
            "px-2.5 pb-1 text-xs font-medium whitespace-nowrap text-muted-foreground",
            labelClassName,
          )}>
          {group.name}
        </h2>
        <ul aria-labelledby={`${id}-${index}`} className='grid gap-1'>
          {group.links.map(({ href, label, Icon }) => (
            <li key={href}>
              <NavLink
                href={href}
                title={collapsed ? label : undefined}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 whitespace-nowrap",
                  linkClassName,
                )}>
                <Icon aria-hidden='true' className='size-5 shrink-0' />
                <span className={labelClassName}>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    ));
}
