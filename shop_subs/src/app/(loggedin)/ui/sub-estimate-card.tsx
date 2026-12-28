"use client";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import DialogMenu, { type DialogControl } from "@/components/dialog-menu";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import LaborForm from "@/app/(loggedin)/ui/labor-form";
import PartForm from "@/app/(loggedin)/ui/part-form";
import { Sub_estimate } from "@/types";
import type { DeleteResult } from "@/lib/api-save";
import { deletePart } from "@/actions/parts";
import { deleteLabor } from "@/actions/labor";
import { deleteOil } from "@/actions/oil";
import OilForm from "./oil-form";
import SubForm from "./sub-form";
import { isBlankLabor, isBlankPart } from "@/lib/estimate";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { deleteSubEstimate, setSubEstimateActive } from "@/actions/sub-estimate";
import { Eye, EyeOff, SquarePen, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";

// "Print this job" checkbox. Saved on the sub estimate (is_active); the print
// page leaves unchecked jobs out, and the API leaves them out of the totals.
function PrintToggle({ sub }: { sub: Sub_estimate }) {
  const saved = sub.is_active ?? true;
  const [printed, setPrinted] = useOptimistic(saved);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleChange(checked: boolean) {
    setError(null);
    startTransition(async () => {
      setPrinted(checked);
      const res = await setSubEstimateActive(sub.id, checked);
      if (!res.success) setError(res.error);
    });
  }

  return (
    <div className='flex flex-wrap items-center gap-2 text-sm'>
      {/* Wrapping the checkbox in its label names it and makes the text
          clickable; Base UI's checkbox is a button, not a native input. */}
      <label className='flex cursor-pointer items-center gap-2 select-none'>
        <Checkbox
          checked={printed}
          disabled={isPending}
          onCheckedChange={handleChange}
        />
        Print this job
      </label>
      {!printed && (
        <span className='text-xs text-muted-foreground'>
          Hidden from the printed estimate
        </span>
      )}
      {error && (
        <span role='alert' className='text-xs text-destructive'>
          {error}
        </span>
      )}
    </div>
  );
}

// A titled list of lines; left out when there are none.
function LineGroup({ title, children }: { title: string; children: ReactNode[] }) {
  if (children.length === 0) return null;
  return (
    <section>
      <h3 className='text-xs font-medium text-muted-foreground'>{title}</h3>
      <ul className='divide-y'>{children}</ul>
    </section>
  );
}

// One labor, part or oil line: description, how the price was reached, price,
// and a menu to edit or delete it.
function Line({
  description,
  detail,
  price,
  noun,
  editForm,
  onDelete,
}: {
  description: string;
  detail: string;
  price: number;
  /** What the line is, e.g. "part", for the menu and delete dialog. */
  noun: string;
  editForm: (control: DialogControl) => ReactNode;
  onDelete: () => Promise<DeleteResult>;
}) {
  const name = description?.trim();
  return (
    <li className='grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 py-1.5 sm:grid-cols-[minmax(0,1fr)_9rem_6rem_auto]'>
      <span className={cn("wrap-break-word", !name && "text-muted-foreground")}>
        {name || "No description"}
      </span>
      <span className='text-xs text-muted-foreground tabular-nums max-sm:col-start-1 max-sm:row-start-2 sm:text-right'>
        {detail}
      </span>
      <span className='text-right font-medium tabular-nums'>
        {formatCurrency(price)}
      </span>
      <DialogMenu
        label={`Actions for ${name || `this ${noun}`}`}
        items={[
          { label: "Edit", icon: <SquarePen />, dialog: editForm },
          {
            label: "Delete",
            icon: <Trash2 />,
            destructive: true,
            dialog: (control) => (
              <ConfirmDeleteButton
                control={control}
                title={`Delete this ${noun}?`}
                description={
                  name ? `"${name}" will be deleted. This can't be undone.` : undefined
                }
                onConfirm={onDelete}
              />
            ),
          },
        ]}
      />
    </li>
  );
}

export default function SubEstimateCard(params: { sub: Sub_estimate }) {
  const sub = params.sub;
  const printed = sub.is_active ?? true;
  const { labor: allLabor = [], parts: allParts = [], oil: allOil = [] } = sub;
  const { totals } = sub;
  // Blank rows are hidden, but can be shown to fill them in or delete them.
  const [showBlank, setShowBlank] = useState(false);
  const blankCount =
    allLabor.filter(isBlankLabor).length +
    [...allParts, ...allOil].filter(isBlankPart).length;
  const labor = allLabor.filter((item) => showBlank || !isBlankLabor(item));
  const parts = allParts.filter((item) => showBlank || !isBlankPart(item));
  const oil = allOil.filter((item) => showBlank || !isBlankPart(item));
  const isEmpty = labor.length + parts.length + oil.length === 0;

  return (
    <Card className={cn("min-w-0", !printed && "border border-dashed ring-0")}>
      <CardContent className='space-y-4'>
        <div className='flex items-start justify-between gap-3'>
          <CardTitle
            className={cn(
              "min-w-0 wrap-break-word",
              !printed && "text-muted-foreground",
            )}>
            {sub.description?.trim() || "Untitled service"}
          </CardTitle>
          <div className='flex shrink-0 items-start gap-3'>
            <div className='text-right'>
              <p className='text-base leading-snug font-semibold tabular-nums'>
                {formatCurrency(totals?.grand_total)}
              </p>
              {!isEmpty && (
                <p className='text-xs text-muted-foreground tabular-nums'>
                  incl. {formatCurrency(totals?.tax)} tax,{" "}
                  {formatCurrency(totals?.shop_fees)} fees
                </p>
              )}
            </div>
            <DialogMenu
              label={`Actions for ${sub.description?.trim() || "this service"}`}
              items={[
                {
                  label: "Edit service",
                  icon: <SquarePen />,
                  dialog: (control) => (
                    <SubForm
                      sub={sub}
                      estimate_id={sub.estimate_id}
                      control={control}
                    />
                  ),
                },
                {
                  label: "Delete service",
                  icon: <Trash2 />,
                  destructive: true,
                  dialog: (control) => (
                    <ConfirmDeleteButton
                      control={control}
                      title={`Delete "${sub.description?.trim() || "this service"}"?`}
                      description="This also deletes its labor, parts and oil. It can't be undone."
                      confirmLabel='Delete service'
                      onConfirm={() => deleteSubEstimate(sub.id, sub.estimate_id)}
                    />
                  ),
                },
              ]}
            />
          </div>
        </div>
        {isEmpty && (
          <p className='text-muted-foreground'>No labor, parts or oil yet.</p>
        )}
        <LineGroup title='Labor'>
          {labor.map((item) => (
            <Line
              key={item.id}
              noun='labor item'
              description={item.description}
              // Older records have a price but no hours.
              detail={
                item.hours > 0 ?
                  `${item.hours} h × ${formatCurrency(item.rate)}`
                : ""
              }
              price={item.price}
              editForm={(control) => (
                <LaborForm labor={item} sub_id={sub.id} control={control} />
              )}
              onDelete={() => deleteLabor(item.id, sub.id)}
            />
          ))}
        </LineGroup>
        <LineGroup title='Parts'>
          {parts.map((item) => (
            <Line
              key={item.id}
              noun='part'
              description={item.description}
              detail={`${item.quantity} × ${formatCurrency(item.price)}`}
              price={item.quantity * item.price}
              editForm={(control) => (
                <PartForm part={item} sub_id={sub.id} control={control} />
              )}
              onDelete={() => deletePart(item.id, sub.id)}
            />
          ))}
        </LineGroup>
        <LineGroup title='Oil and fluids'>
          {oil.map((item) => (
            <Line
              key={item.id}
              noun='oil item'
              description={item.description}
              detail={`${item.quantity} × ${formatCurrency(item.price)}`}
              price={item.quantity * item.price}
              editForm={(control) => (
                <OilForm oil={item} sub_id={sub.id} control={control} />
              )}
              onDelete={() => deleteOil(item.id, sub.id)}
            />
          ))}
        </LineGroup>
        {blankCount > 0 && (
          <div className='flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
            {blankCount} blank {blankCount === 1 ? "line" : "lines"}
            {showBlank ? " shown, but not printed" : " hidden"}
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={() => setShowBlank(!showBlank)}>
              {showBlank ? "Hide" : "Show"}
              {showBlank ?
                <EyeOff data-icon='inline-end' aria-hidden='true' />
              : <Eye data-icon='inline-end' aria-hidden='true' />}
            </Button>
          </div>
        )}
        <div className='flex flex-wrap items-center justify-between gap-3 border-t pt-3'>
          <div className='flex flex-wrap gap-2'>
            <LaborForm labor={null} sub_id={sub.id} />
            <PartForm part={null} sub_id={sub.id} />
            <OilForm oil={null} sub_id={sub.id} />
          </div>
          <PrintToggle sub={sub} />
        </div>
      </CardContent>
    </Card>
  );
}
