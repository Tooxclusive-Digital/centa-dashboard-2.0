"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useSalesCentaOptions } from "@/features/integrations/salescenta/api";
import { accessStepUrl } from "@/features/integrations/salescenta/ui/access-step";
import { useReport } from "@/features/reports/hooks/use-report";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { FilterSelect } from "@/shared/ui/filter-select";
import { FormActions } from "@/shared/ui/form-actions";
import FormError from "@/shared/ui/form-error";
import { AlertCircleIcon, PencilIcon, RepeatIcon, UserPlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { MobileRow } from "@/shared/ui/mobile-row";
import { StatTile } from "@/shared/ui/stat-tile";
import { extractErrorMessage } from "@/shared/utils/errorHandler";
import type { CompanyElements } from "@/types/company-elements";

import {
  useImportUpload,
  useUploadCheck,
  type CheckedRow,
  type Choices,
  type NameList,
  type UploadCheck,
  type UploadResult,
} from "../api";
import type { UploadRow } from "../fields";
import { people } from "../format";
import { fieldsInUse, FixRowDialog } from "./fix-row-dialog";
import { NewNames } from "./new-names";

type Row = CheckedRow & { onEdit: () => void };

const ACTIONS = {
  add: { label: "Will be added", variant: "paid" },
  update: { label: "Will be updated", variant: "completed" },
  skip: { label: "Needs fixing", variant: "rejected" },
} as const;

const ActionBadge = ({ row }: { row: Row }) => (
  <Badge variant={ACTIONS[row.action].variant} className="normal-case">
    {ACTIONS[row.action].label}
  </Badge>
);

/** Why it's left out, or anything worth knowing about it. */
function Note({ row }: { row: Row }) {
  if (row.error) return <span className="font-normal text-danger-ink">{row.error}</span>;
  if (!row.warnings.length) return null;
  return <span className="font-normal text-ink-2">{row.warnings.join(" ")}</span>;
}

const EditButton = ({ row }: { row: Row }) => (
  <Button
    variant="ghost"
    size="icon"
    className="size-9"
    title="Edit"
    aria-label={`Edit row ${row.rowIndex}${row.name ? `, ${row.name}` : ""}`}
    onClick={row.onEdit}
  >
    <PencilIcon />
  </Button>
);

const dash = (value?: string) => value || <span className="text-ink-3">None</span>;

const columns: ColumnDef<Row>[] = [
  {
    accessorKey: "name",
    header: "Person",
    cell: ({ row: { original: row } }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-semibold text-ink">{row.name || `Row ${row.rowIndex}`}</span>
        <span className="truncate text-[13px] font-normal text-ink-3">{row.email || "No email"}</span>
      </span>
    ),
  },
  {
    accessorKey: "startDate",
    header: "Starts",
    cell: ({ row }) => <span className="whitespace-nowrap font-normal tabular-nums">{dash(row.original.startDate)}</span>,
  },
  {
    accessorKey: "department",
    header: "Department",
    meta: { className: "hidden lg:table-cell" },
    cell: ({ row }) => <span className="font-normal">{dash(row.original.department)}</span>,
  },
  {
    accessorKey: "jobRole",
    header: "Job role",
    meta: { className: "hidden lg:table-cell" },
    cell: ({ row }) => <span className="font-normal">{dash(row.original.jobRole)}</span>,
  },
  {
    accessorKey: "action",
    header: "What happens",
    cell: ({ row }) => (
      <span className="flex max-w-[380px] flex-col items-start gap-1.5">
        <ActionBadge row={row.original} />
        <Note row={row.original} />
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <EditButton row={row.original} />
      </div>
    ),
  },
];

const ReviewMobileRow = ({ row: { original: row } }: DataTableMobileRowProps<Row>) => (
  <MobileRow
    title={row.name || `Row ${row.rowIndex}`}
    subtitle={row.email || "No email"}
    trailing={<ActionBadge row={row} />}
  >
    <span className="flex items-start justify-between gap-3 text-[13px]">
      <span>
        <Note row={row} />
      </span>
      <EditButton row={row} />
    </span>
  </MobileRow>
);

const SHOW = {
  "Needs fixing": (row: CheckedRow) => row.action === "skip",
  "With a note": (row: CheckedRow) => row.warnings.length > 0,
} as const;

/** "Add 14 people and update 2" */
function submitLabel({ add, update }: UploadCheck["counts"]) {
  if (!add) return update ? `Update ${people(update)}` : "Add people";
  return `Add ${people(add)}${update ? ` and update ${update}` : ""}`;
}

export function ReviewStep({
  id,
  startingRows,
  onBack,
  onAdded,
}: {
  id: string;
  startingRows: UploadRow[];
  onBack?: () => void;
  onAdded: (result: UploadResult, rows: UploadRow[]) => void;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(startingRows);
  const [choices, setChoices] = useState<Choices>({});
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [show, setShow] = useState("all");
  const [error, setError] = useState("");

  const check = useUploadCheck(id, version, rows, choices);
  const { data: elements } = useReport<CompanyElements>(["company-elements"], "/api/company/company-elements");
  const add = useImportUpload();
  // With SalesCenta connected, "Who will use SalesCenta?" is asked next.
  const salescenta = useSalesCentaOptions();

  const checked = check.data?.rows;
  const visible = useMemo<Row[]>(() => {
    const keep = SHOW[show as keyof typeof SHOW];
    return (checked ?? [])
      .filter((row) => !keep || keep(row))
      .map((row) => ({ ...row, onEdit: () => setEditing(row.rowIndex) }));
  }, [checked, show]);

  if (check.isError && !check.data) {
    return (
      <>
        <LoadError message={extractErrorMessage(check.error)} onRetry={() => check.refetch()} />
        {onBack ? (
          <FormActions>
            <Button variant="outline" onClick={onBack}>
              Back to columns
            </Button>
          </FormActions>
        ) : null}
      </>
    );
  }
  if (!check.data) return <Skeleton className="h-[420px] rounded-[20px]" />;

  const { counts, newNames } = check.data;
  const ready = counts.add + counts.update;

  const choose = (list: NameList, name: string, use: string | null) => {
    const picks = { ...choices[list] };
    if (use) picks[name] = use;
    else delete picks[name];
    setChoices({ ...choices, [list]: picks });
    setVersion((n) => n + 1);
  };

  const submit = () => {
    setError("");
    add.mutate(
      { rows, choices },
      {
        onError: (problem) => setError(extractErrorMessage(problem)),
        onSuccess: (result) => {
          const ids = result.createdEmployeeIds;
          if (!result.failedRows.length && salescenta.data?.connected && ids.length) {
            toast.success(`${people(result.successCount)} added`, {
              description: `${people(result.invitedCount)} will get an email inviting them to sign in.`,
            });
            router.push(accessStepUrl({ employeeIds: ids, from: "upload", next: "/dashboard/employees" }));
            return;
          }
          onAdded(result, rows);
        },
      },
    );
  };

  return (
    <>
      {error ? <FormError message={error} /> : null}
      <section aria-label="What this upload will do" className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        <StatTile icon={<UserPlusIcon />} label="To add" value={counts.add} />
        <StatTile icon={<RepeatIcon />} label="To update" value={counts.update} footer="Already on your staff list" />
        <StatTile
          icon={<AlertCircleIcon />}
          label="Need fixing"
          value={counts.skip}
          footer={counts.skip ? "Left out unless you fix them" : undefined}
        />
      </section>

      <NewNames newNames={newNames} choices={choices} rows={rows} elements={elements} onChoose={choose} />

      <section aria-label="Every row">
        <DataTable
          columns={columns}
          data={visible}
          getRowId={(row) => String(row.rowIndex)}
          mobileRow={ReviewMobileRow}
          preserveOrder
          disableRowSelection
          toolbarRight={
            <FilterSelect
              value={show}
              onChange={setShow}
              allLabel="Every row"
              options={Object.keys(SHOW)}
              label="Which rows to show"
            />
          }
        />
      </section>

      <FormActions>
        <Button onClick={submit} isLoading={add.isPending} disabled={!ready || check.isFetching || add.isPending}>
          {submitLabel(counts)}
        </Button>
        {onBack ? (
          <Button variant="outline" onClick={onBack} disabled={add.isPending}>
            Back to columns
          </Button>
        ) : null}
        <p role="status" className="text-sm text-ink-2">
          {check.isFetching
            ? "Checking…"
            : counts.skip
              ? `${people(counts.skip)} will be left out until ${counts.skip === 1 ? "that row is" : "those rows are"} fixed.`
              : null}
        </p>
      </FormActions>

      {editing !== null && rows[editing - 1] ? (
        <FixRowDialog
          row={rows[editing - 1]}
          fields={fieldsInUse(rows)}
          problem={checked?.find((row) => row.rowIndex === editing)?.error}
          onClose={() => setEditing(null)}
          onSave={(fixed) => {
            setRows(rows.map((row, index) => (index === editing - 1 ? fixed : row)));
            setVersion((n) => n + 1);
            setEditing(null);
          }}
        />
      ) : null}
    </>
  );
}
