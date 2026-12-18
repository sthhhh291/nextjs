"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type DialogControl = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type DialogMenuItem = {
  label: string;
  icon: ReactNode;
  destructive?: boolean;
  /** The dialog this item opens, controlled by the menu. */
  dialog: (control: DialogControl) => ReactNode;
};

// A "⋯" button whose menu items each open a dialog. Each opening gets a new
// key, so a form always starts from the latest saved values; the dialog stays
// mounted after closing so its save and closing animation can finish.
export default function DialogMenu({
  label,
  items,
  size = "icon-sm",
  variant = "ghost",
  trigger,
}: {
  /** Accessible name of the button, e.g. "Actions for Brake pads". */
  label: string;
  items: DialogMenuItem[];
  size?: "icon" | "icon-sm" | "sm";
  variant?: "ghost" | "outline";
  /** Button content to show in place of the "⋯" icon. */
  trigger?: ReactNode;
}) {
  const [active, setActive] = useState<{ index: number; key: number }>();
  const [open, setOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button type='button' variant={variant} size={size} aria-label={label} />
          }>
          {trigger ?? <Ellipsis aria-hidden='true' />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-auto min-w-40'>
          {items.map((item, index) => (
            <DropdownMenuItem
              key={item.label}
              variant={item.destructive ? "destructive" : "default"}
              onClick={() => {
                setActive((last) => ({ index, key: (last?.key ?? 0) + 1 }));
                setOpen(true);
              }}>
              {item.label}
              <span aria-hidden='true' className='ml-auto pl-4'>
                {item.icon}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {active && (
        <Fragment key={active.key}>
          {items[active.index]?.dialog({ open, onOpenChange: setOpen })}
        </Fragment>
      )}
    </>
  );
}
