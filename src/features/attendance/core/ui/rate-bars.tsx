/** One labelled percentage bar per row; the numbers are always written out. */
export function RateBars({
  rows,
}: {
  rows: { label: string; percent: number; detail?: string }[];
}) {
  return (
    <ul className="flex flex-col gap-3.5">
      {rows.map(({ label, percent, detail }) => (
        <li key={label} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink-2">{label}</span>
            <span className="shrink-0 tabular-nums">
              {detail ? <span className="mr-2 text-[13px] text-ink-3">{detail}</span> : null}
              <span className="font-semibold text-ink">{percent}%</span>
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-1.5 overflow-hidden rounded-full bg-[#EDF0F2]"
          >
            <div
              className="h-1.5 rounded-full bg-[#1C8792]"
              style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
