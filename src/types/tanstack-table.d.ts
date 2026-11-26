import "@tanstack/react-table";

declare module "@tanstack/react-table" {
  // Extra per-column settings our DataTable reads.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Classes for the column's header and cells. */
    className?: string;
  }
}
