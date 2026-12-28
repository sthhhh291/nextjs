"use client";
import { keepTypedValues, useDialogError } from "@/lib/dialog-form";
import { saveEstimate } from "@/actions/estimate";
import { useId, startTransition, useActionState } from "react";
import type { CarCustomer, Employee, Estimate } from "@/types";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
import { FieldGroup, FieldSet, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  SelectContent,
  Select,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectItem,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { ChevronDownIcon } from "lucide-react";
import { format, parseISO } from "date-fns";
import CarComboBox from "./car-combobox";
import VehicleQuickAdd from "./vehicle-quick-add";
import { parseDay } from "@/lib/utils";
import { Plus, Save, SquarePen } from "lucide-react";
import { getEmployees } from "@/actions/employees";

export default function EstimateForm(params: {
  estimate: Estimate | null;
  /** The vehicle for a new estimate; `null` shows a vehicle picker instead. */
  car_id: number | null;
  /** Starting date (YYYY-MM-DD) for a new estimate; defaults to today. */
  defaultDate?: string;
  /** Employees for the picker, when the page already has them (e.g. one
      form per schedule row); otherwise the form loads them itself. */
  employees?: Employee[];
  /** Show the Edit button as a full-size outlined button, for page headers. */
  outlined?: boolean;
  /** Show only the Edit button's icon on phones, for list rows. */
  compact?: boolean;
}) {
  const fieldId = useId();
  const data = params.estimate;
  const car_id = params.car_id;
  const [state, formAction, isPending] = useActionState(saveEstimate, {
    error: null,
    success: false,
    estimate: null,
  });
  const { error, clearError } = useDialogError(state);
  const preloadedEmployees = params.employees;
  const [loadedEmployees, setEmployees] = useState<Employee[]>([]);
  const employees = preloadedEmployees ?? loadedEmployees;
  // Read stored dates as calendar days (see parseDay) so editing an estimate
  // never shifts it by a day.
  const [date, setDate] = useState<Date | undefined>(() => {
    if (data?.date) return parseDay(data.date);
    if (params.defaultDate) return parseISO(params.defaultDate);
    return new Date();
  });
  const [hours, setHours] = useState(data?.hours || "");
  const [mileage, setMileage] = useState(data?.mileage || "");
  const [estimate_type, setEstimate_type] = useState(data?.estimate_type || "");
  const [open, setOpen] = useState(false);
  const [car, setCar] = useState<CarCustomer | null>(null);
  const buttonAction = data?.id ? "Save" : "Create estimate";

  const estimate_types = [
    { value: "repair_order", label: "Repair Order" },
    { value: "estimate", label: "Estimate" },
    // {value:'repair_order', label:'Repair Order'},
  ];

  useEffect(() => {
    if (preloadedEmployees) return;
    let active = true;

    const loadEmployees = async () => {
      try {
        const data = await getEmployees();
        if (active) {
          setEmployees(data);
        }
      } catch (error) {
        console.error("Failed to load employees:", error);
      }
    };

    loadEmployees();

    return () => {
      active = false;
    };
  }, [preloadedEmployees]);

  useEffect(() => {
    if (!isPending && state.success) {
      startTransition(() => {
        setOpen(false);
        setCar(null);
      });
    }
  }, [isPending, state.success]);

  function changeOpen(next: boolean) {
    if (next) clearError();
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button
            variant={
              !data ? "default"
              : params.outlined ?
                "outline"
              : "ghost"
            }
            size={data && !params.outlined ? "sm" : "default"}
            className={params.compact ? "max-sm:size-10" : undefined}
            aria-label={data ? "Edit estimate" : undefined}>
            {data ?
              <span className={params.compact ? "max-sm:sr-only" : undefined}>
                Edit
              </span>
            : "New estimate"}
            {data ?
              <SquarePen data-icon='inline-end' aria-hidden='true' />
            : <Plus data-icon='inline-end' aria-hidden='true' />}
          </Button>
        }
      />
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{data ? "Edit estimate" : "New estimate"}</DialogTitle>
        </DialogHeader>
        {/* Remount when the saved record changes so the fields pick up the new
            defaults (Base UI warns if an uncontrolled default changes in place). */}
        <form
          key={JSON.stringify(data)}
          ref={keepTypedValues}
          action={formAction}
          className='grid grid-cols-1 gap-6 sm:grid-cols-2'>
          {data && <input type='hidden' name='id' value={data.id} />}
          {car_id !== null && (
            <input type='hidden' name='car_id' value={car_id} />
          )}
          <input
            type='hidden'
            name='date'
            value={date ? format(date, "yyyy-MM-dd") : ""}
          />
          {car_id === null && (
            <Field className='sm:col-span-2'>
              <Label htmlFor='estimate-car'>Vehicle</Label>
              <CarComboBox id='estimate-car' value={car} onValueChange={setCar} />
              <div className='flex flex-wrap items-center gap-2'>
                <span className='text-xs text-muted-foreground'>
                  Not listed?
                </span>
                <VehicleQuickAdd mode='car' onCreated={setCar} />
                <VehicleQuickAdd mode='customer' onCreated={setCar} />
              </div>
            </Field>
          )}
          <FieldGroup>
            <FieldSet>
              <Label htmlFor={`${fieldId}-employee_id`}>Employee</Label>
              <Select
                items={employees.map((employee) => ({
                  value: String(employee.id),
                  label: `${employee.first_name} ${employee.last_name}`,
                }))}
                name='employee_id'
                defaultValue={data?.employee_id?.toString() ?? null}>
                <SelectTrigger
                  id={`${fieldId}-employee_id`}
                  className='w-full max-w-48'>
                  <SelectValue placeholder='Select an employee' />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Employees</SelectLabel>
                    {employees.map((employee) => (
                      <SelectItem key={employee.id} value={String(employee.id)}>
                        {employee.first_name} {employee.last_name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Field>
                <Label htmlFor={`${fieldId}-date`}>Date</Label>
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button
                        id={`${fieldId}-date`}
                        aria-label={`Date, ${date ? format(date, "PPP") : "none picked"}`}
                        variant={"outline"}
                        data-empty={!date}
                        className='w-full justify-between text-left font-normal data-[empty=true]:text-muted-foreground sm:w-53'>
                        {date ? format(date, "PPP") : <span>Pick a date</span>}
                        <ChevronDownIcon data-icon='inline-end' />
                      </Button>
                    }
                  />
                  <PopoverContent className='w-auto p-0' align='start'>
                    <Calendar
                      mode='single'
                      selected={date}
                      onSelect={setDate}
                      defaultMonth={date}
                    />
                  </PopoverContent>
                </Popover>
              </Field>
            </FieldSet>
          </FieldGroup>
          <FieldGroup>
            <Field>
              <Label htmlFor={`${fieldId}-hours`}>Hours</Label>
              <Input
                id={`${fieldId}-hours`}
                type='text'
                name='hours'
                placeholder='Hours Taken...'
                defaultValue={data?.hours?.toString() ?? "0"}
                // onChange={(e) => setHours(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor={`${fieldId}-mileage`}>Mileage</Label>
              <Input
                id={`${fieldId}-mileage`}
                type='text'
                name='mileage'
                placeholder='Mileage...'
                defaultValue={data?.mileage?.toString() ?? "0"}
                // onChange={(e) => setMileage(e.target.value)}
              />
            </Field>
          </FieldGroup>
          <FieldGroup>

          <Label htmlFor={`${fieldId}-estimate_type`}>Estimate Type</Label>
          <Select
            items={estimate_types}
            name='estimate_type'
            defaultValue={data?.estimate_type ?? "estimate"}
            >
            <SelectTrigger
              id={`${fieldId}-estimate_type`}
              className='w-full max-w-48'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Estimate Type</SelectLabel>
                {estimate_types.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
                </FieldGroup>
          <Field className='sm:col-span-2'>
            <Label htmlFor={`${fieldId}-public_notes`}>Customer notes</Label>
            <Textarea
              id={`${fieldId}-public_notes`}
              name='public_notes'
              placeholder='Printed on the estimate...'
              defaultValue={data?.public_notes ?? ""}
            />
          </Field>
          <Field className='sm:col-span-2'>
            <Label htmlFor={`${fieldId}-private_notes`}>Shop notes</Label>
            <Textarea
              id={`${fieldId}-private_notes`}
              name='private_notes'
              placeholder='Only shown in the shop, never printed...'
              defaultValue={data?.private_notes ?? ""}
            />
          </Field>
          {error && (
            <p role='alert' className='text-sm text-destructive sm:col-span-2'>
              {error}
            </p>
          )}
          <SubmitButton className='sm:col-span-2' icon={data ? <Save /> : <Plus />}>
            {buttonAction}
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
