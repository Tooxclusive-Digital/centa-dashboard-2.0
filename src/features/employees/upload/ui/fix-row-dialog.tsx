"use client";

import { useId, useState, type FormEvent } from "react";

import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

import { fieldLabel, UPLOAD_FIELDS, type UploadRow } from "../fields";

type RowField = keyof UploadRow;
const REQUIRED: RowField[] = ["firstName", "lastName", "email", "startDate"];

/** The columns worth showing: the four everyone needs, and any the file has. */
export function fieldsInUse(rows: readonly UploadRow[]): RowField[] {
  return UPLOAD_FIELDS.map((field) => field.key)
    .filter((key): key is RowField => key !== "fullName" && key !== "monthlySalary")
    .filter((key) => REQUIRED.includes(key) || rows.some((row) => row[key]));
}

/** Puts one row right without going back to the spreadsheet. */
export function FixRowDialog({
  row,
  fields,
  problem,
  onSave,
  onClose,
}: {
  row: UploadRow;
  fields: RowField[];
  problem?: string;
  onSave: (row: UploadRow) => void;
  onClose: () => void;
}) {
  const id = useId();
  const [values, setValues] = useState<UploadRow>(row);

  const save = (event: FormEvent) => {
    event.preventDefault();
    onSave(
      Object.fromEntries(
        Object.entries(values)
          .map(([key, value]) => [key, value.trim()])
          .filter(([, value]) => value),
      ) as UploadRow,
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit this row</DialogTitle>
          <DialogDescription>{problem ?? "This changes the upload, not your spreadsheet."}</DialogDescription>
        </DialogHeader>
        <form id={`${id}-form`} onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field} className="flex flex-col gap-1.5">
              <Label htmlFor={`${id}-${field}`} className="text-sm font-semibold text-ink">
                {fieldLabel(field)}
              </Label>
              <Input
                id={`${id}-${field}`}
                value={values[field] ?? ""}
                placeholder={field === "startDate" ? "15/01/2026" : undefined}
                onChange={(event) => setValues({ ...values, [field]: event.target.value })}
              />
            </div>
          ))}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={`${id}-form`}>
            Save row
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
