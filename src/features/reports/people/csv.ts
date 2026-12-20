/**
 * Downloads rows as a CSV file, built in the browser from what the report
 * already shows. Values are quoted, and ones that could run as a formula in
 * a spreadsheet are prefixed so they stay text.
 */
export function downloadCsv<T>(
  filename: string,
  rows: T[],
  columns: { header: string; value: (row: T) => string | number | null | undefined }[],
) {
  const cell = (value: string | number | null | undefined) => {
    let text = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const lines = [
    columns.map((c) => cell(c.header)).join(","),
    ...rows.map((row) => columns.map((c) => cell(c.value(row))).join(",")),
  ];
  // A byte-order mark so Excel reads names with accents correctly.
  const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
