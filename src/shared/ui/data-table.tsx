"use client";

import * as React from "react";
import {
  ColumnDef,
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  PaginationState,
  Row,
  Table as TableType,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ROW_CLICK_IGNORE,
} from "@/shared/ui/table";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { SlSocialDropbox } from "react-icons/sl";
import { FaSearch } from "react-icons/fa";

export type DataTableMobileRowProps<TData> = {
  row: Row<TData>;
  table: TableType<TData>;
  onRowClick?: (row: TData) => void;
};

export type DataTableSelectionAction<TData> = {
  label: string;
  onClick: (args: {
    selectedRows: Row<TData>[];
    selectedData: TData[];
    table: TableType<TData>;
    clearSelection: () => void;
  }) => void | Promise<void>;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  disabled?: (args: {
    selectedRows: Row<TData>[];
    selectedData: TData[];
  }) => boolean;
};

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[] | undefined;

  filterKey?: string;
  filterPlaceholder?: string;

  /** toolbar */
  toolbarRight?: React.ReactNode;
  toolbarLeft?: React.ReactNode;

  /** paging */
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  allowCustomPageSize?: boolean;

  onRowClick?: (row: TData) => void;

  /** footer */
  disableRowSelection?: boolean;

  /** ✅ mobile renderer */
  mobileRow?: React.ComponentType<DataTableMobileRowProps<TData>>;
  hideTableOnMobile?: boolean;

  /** optional */
  showSearch?: boolean;

  /** ✅ selection */
  enableSelection?: boolean; // default false
  selectionActions?: DataTableSelectionAction<TData>[]; // actions shown when any selected

  /** ✅ default sorting (applied once on mount) */
  defaultSorting?: SortingState;
}

export function DataTable<TData, TValue>({
  columns,
  data,

  filterKey,
  filterPlaceholder,

  toolbarRight,
  toolbarLeft,

  defaultPageSize = 50,
  pageSizeOptions = [50, 100, 150, 200],
  allowCustomPageSize = false,

  onRowClick,

  disableRowSelection = false,

  mobileRow: MobileRow,
  hideTableOnMobile = false,

  showSearch = true,

  enableSelection = false,
  selectionActions = [],

  defaultSorting = [],
}: DataTableProps<TData, TValue>) {
  // ✅ apply defaultSorting ONCE (no useEffect to avoid infinite loops)
  const initialSortingRef = React.useRef<SortingState>(defaultSorting);
  const [sorting, setSorting] = React.useState<SortingState>(
    initialSortingRef.current,
  );

  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: defaultPageSize,
  });

  const [customOpen, setCustomOpen] = React.useState(false);
  const [customValue, setCustomValue] = React.useState<string>("");

  const selectionColumn = React.useMemo<ColumnDef<TData, TValue>>(
    () => ({
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
      meta: { className: "w-10 text-center" } as any,
    }),
    [],
  );

  const finalColumns = React.useMemo(() => {
    if (!enableSelection || disableRowSelection) return columns;
    return [selectionColumn, ...columns];
  }, [columns, enableSelection, disableRowSelection, selectionColumn]);

  const table = useReactTable({
    data: data ?? [],
    columns: finalColumns,

    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,

    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),

    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      pagination,
    },
  });

  const pageSize = table.getState().pagination.pageSize;
  const rows = table.getRowModel().rows;

  const applyCustomPageSize = (value: string) => {
    setCustomValue(value);
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) table.setPageSize(n);
  };

  const selectedRows = table.getSelectedRowModel().rows;
  const selectedData = selectedRows.map((r) => r.original);
  const hasSelection =
    enableSelection && !disableRowSelection && selectedRows.length > 0;

  const clearSelection = () => table.resetRowSelection();

  return (
    <div className="w-full mt-5">
      {(filterKey && showSearch) ||
      toolbarLeft ||
      toolbarRight ||
      hasSelection ? (
        <div className="flex w-full flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {toolbarLeft}

            {hasSelection && selectionActions.length > 0 ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-ink-3">
                  {selectedRows.length} selected
                </span>

                {selectionActions.map((a) => {
                  const isDisabled =
                    a.disabled?.({ selectedRows, selectedData }) ?? false;

                  return (
                    <Button
                      key={a.label}
                      variant={a.variant ?? "outline"}
                      size={a.size ?? "sm"}
                      disabled={isDisabled}
                      onClick={() =>
                        a.onClick({
                          selectedRows,
                          selectedData,
                          table,
                          clearSelection,
                        })
                      }
                    >
                      {a.label}
                    </Button>
                  );
                })}

                <Button variant="ghost" size="sm" onClick={clearSelection}>
                  Clear
                </Button>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
            {filterKey && showSearch && (
              <Input
                placeholder={filterPlaceholder ?? "Filter..."}
                value={
                  (table.getColumn(filterKey)?.getFilterValue() as string) ?? ""
                }
                onChange={(event) =>
                  table.getColumn(filterKey)?.setFilterValue(event.target.value)
                }
                className="w-full sm:w-72"
                leftIcon={<FaSearch size={15} />}
              />
            )}
            {toolbarRight}
          </div>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-line-soft bg-white">
        {MobileRow ? (
          <div className="block sm:hidden">
            {rows.length ? (
              <div className="divide-y">
                {rows.map((row) => (
                  <MobileRow
                    key={row.id}
                    row={row}
                    table={table}
                    onRowClick={onRowClick}
                  />
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-ink-3">
                <div className="flex flex-col items-center justify-center gap-2">
                  <SlSocialDropbox size={56} />
                  <span className="text-sm">No record found</span>
                </div>
              </div>
            )}
          </div>
        ) : null}

        <div
          className={hideTableOnMobile || MobileRow ? "hidden sm:block" : ""}
        >
          <Table>
            <TableHeader className="text-sm">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={`py-3 ${
                        (header.column.columnDef.meta as any)?.className ?? ""
                      }`}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody className="text-sm">
              {rows.length ? (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={!onRowClick ? undefined : (e) => {
                      // Let links, buttons, checkboxes and menus inside the
                      // row do their own thing, and don't navigate while the
                      // user is selecting text.
                      const target = e.target as HTMLElement;
                      // Clicks inside portaled dialogs/menus opened from this
                      // row still bubble here through React — ignore them.
                      if (!e.currentTarget.contains(target)) return;
                      if (target.closest(ROW_CLICK_IGNORE)) return;
                      if (window.getSelection()?.toString()) return;
                      onRowClick(row.original);
                    }}
                    onKeyDown={!onRowClick ? undefined : (e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onRowClick(row.original);
                      }
                    }}
                    className={
                      onRowClick
                        ? "cursor-pointer transition-colors hover:bg-[#F8FAFB] focus-visible:bg-primary-soft/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/40"
                        : ""
                    }
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={`font-medium ${
                          // status renders its own badge, so keep px at 0 but
                          // match the row height of every other cell
                          cell.column.id === "status" ? "px-0 py-3" : "py-3"
                        } ${(cell.column.columnDef.meta as any)?.className ?? ""}`}
                      >
                        {cell.column.id === "actions" ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onPointerDown={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </div>
                        ) : cell.column.id === "select" ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onPointerDown={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                            className="flex justify-center"
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </div>
                        ) : (
                          flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={finalColumns.length}
                    className="h-40 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-2 text-ink-3">
                      <SlSocialDropbox size={70} />
                      <span className="text-sm">No record found</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {!disableRowSelection && (
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-ink-3">
            {table.getFilteredRowModel().rows.length} total record(s)
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-ink-3">Rows:</span>

              <select
                className="h-9 cursor-pointer rounded-[10px] border-[1.5px] border-line bg-white px-2 text-sm text-ink"
                value={customOpen ? "custom" : String(pageSize)}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "custom") {
                    setCustomOpen(true);
                    setCustomValue(String(pageSize));
                  } else {
                    setCustomOpen(false);
                    setCustomValue("");
                    table.setPageSize(Number(v));
                  }
                }}
              >
                {pageSizeOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
                {allowCustomPageSize && <option value="custom">Custom…</option>}
              </select>

              {allowCustomPageSize && customOpen && (
                <Input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="e.g. 25"
                  className="w-24"
                  value={customValue}
                  onChange={(e) => applyCustomPageSize(e.target.value)}
                />
              )}
            </div>

            <div className="space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
