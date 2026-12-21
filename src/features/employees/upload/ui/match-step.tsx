"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";

import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { FormActions } from "@/shared/ui/form-actions";
import { MobileRow } from "@/shared/ui/mobile-row";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import {
  asDate,
  rematch,
  stillNeeded,
  toUploadRows,
  UPLOAD_FIELDS,
  type FileRow,
  type Matches,
  type UploadField,
} from "../fields";
import { people } from "../format";

const LEAVE_OUT = "leave-out";

type Column = {
  header: string;
  /** What's in it, from its first few rows. */
  sample: string;
  field: UploadField | "";
  onChange: (field: UploadField | "") => void;
};

function FieldSelect({ column }: { column: Column }) {
  return (
    <Select
      value={column.field || LEAVE_OUT}
      onValueChange={(value) => column.onChange(value === LEAVE_OUT ? "" : (value as UploadField))}
    >
      <SelectTrigger className="w-full max-w-[260px]" aria-label={`What “${column.header}” is`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={LEAVE_OUT}>Leave out</SelectItem>
        {UPLOAD_FIELDS.map((field) => (
          <SelectItem key={field.key} value={field.key}>
            {field.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const columns: ColumnDef<Column>[] = [
  {
    accessorKey: "header",
    header: "Column in your file",
    cell: ({ row }) => <span className="font-semibold text-ink">{row.original.header}</span>,
  },
  {
    accessorKey: "sample",
    header: "What’s in it",
    cell: ({ row }) => (
      <span className="block max-w-[320px] truncate font-normal text-ink-3">{row.original.sample || "Empty"}</span>
    ),
  },
  {
    accessorKey: "field",
    header: "Add it as",
    cell: ({ row }) => <FieldSelect column={row.original} />,
  },
];

const ColumnMobileRow = ({ row }: DataTableMobileRowProps<Column>) => (
  <MobileRow title={row.original.header} subtitle={row.original.sample || "Empty"}>
    <FieldSelect column={row.original} />
  </MobileRow>
);

export function MatchStep({
  file,
  matches,
  onChange,
  onBack,
  onNext,
}: {
  file: { name: string; headers: string[]; rows: FileRow[] };
  matches: Matches;
  onChange: (matches: Matches) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const rows = useMemo<Column[]>(
    () =>
      file.headers.map((header) => {
        const field = matches[header] ?? "";
        const sample = file.rows
          .map((row) => (field === "startDate" ? asDate(row[header]) : String(row[header] ?? "").trim()))
          .filter(Boolean)
          .slice(0, 3)
          .join(", ");
        return { header, sample, field, onChange: (next) => onChange(rematch(matches, header, next)) };
      }),
    [file, matches, onChange],
  );
  const needed = stillNeeded(matches);
  const count = useMemo(() => toUploadRows(file.rows, matches).length, [file.rows, matches]);

  return (
    <>
      <section aria-labelledby="match-title" className="flex flex-col gap-1">
        <h2 id="match-title" className="text-base font-semibold text-ink">
          Check what each column is
        </h2>
        <p className="text-sm text-ink-2">
          {file.name}, {people(count)}. We’ve matched what we recognised; change any that are wrong.
        </p>
        <DataTable
          columns={columns}
          data={rows}
          getRowId={(row) => row.header}
          mobileRow={ColumnMobileRow}
          showSearch={false}
          preserveOrder
          disableRowSelection
          defaultPageSize={20}
        />
      </section>
      <FormActions>
        <Button onClick={onNext} disabled={needed.length > 0 || !count}>
          Check {people(count)}
        </Button>
        <Button variant="outline" onClick={onBack}>
          Choose another file
        </Button>
        {needed.length ? (
          <p role="status" className="text-sm text-ink-2">
            Say which column is their {needed.join(", their ")}.
          </p>
        ) : null}
      </FormActions>
    </>
  );
}
