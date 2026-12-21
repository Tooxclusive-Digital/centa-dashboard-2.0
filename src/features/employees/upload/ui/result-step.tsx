"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSalesCentaOptions } from "@/features/integrations/salescenta/api";
import { accessStepUrl } from "@/features/integrations/salescenta/ui/access-step";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { CheckCircleIcon } from "@/shared/ui/icons";

import type { UploadResult } from "../api";
import { namesCount, people } from "../format";

/** "14 people added and 2 updated" */
function headline({ successCount: added, updatedCount: updated }: UploadResult) {
  if (!added) return `${people(updated)} updated`;
  return `${people(added)} added${updated ? ` and ${updated} updated` : ""}`;
}

/** What the upload did, and a way back to any rows it left out. */
export function ResultStep({
  result,
  onFix,
  onAnother,
}: {
  result: UploadResult;
  onFix: () => void;
  onAnother: () => void;
}) {
  const router = useRouter();
  const salescenta = useSalesCentaOptions();
  const { failedRows, createdEmployeeIds, invitedCount } = result;
  const names = namesCount(result.addedNames);
  const askSalesCenta = salescenta.data?.connected && createdEmployeeIds.length > 0;

  return (
    <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
      <section
        role="status"
        className="flex items-start gap-4 rounded-[20px] border border-line-soft bg-white px-[22px] py-[22px] sm:px-6"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-ink [&_svg]:size-5">
          <CheckCircleIcon />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-ink">{headline(result)}</h2>
          <p className="text-sm text-ink-2">
            {[
              invitedCount
                ? `${people(invitedCount)} will get an email inviting them to sign in.`
                : "",
              names ? `We also created ${names}.` : "",
            ]
              .filter(Boolean)
              .join(" ")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {askSalesCenta ? (
              <Button
                onClick={() =>
                  router.push(
                    accessStepUrl({ employeeIds: createdEmployeeIds, from: "upload", next: "/dashboard/employees" }),
                  )
                }
              >
                Choose who uses SalesCenta
              </Button>
            ) : null}
            <Button variant={askSalesCenta ? "outline" : "default"} asChild>
              <Link href="/dashboard/employees">Go to employees</Link>
            </Button>
            <Button variant="outline" onClick={onAnother}>
              Upload another file
            </Button>
          </div>
        </div>
      </section>

      {failedRows.length ? (
        <DashboardCard
          title={`${people(failedRows.length)} left out`}
          description="Fix them here. Everyone else is already in, so nobody is added twice."
          action={<Button onClick={onFix}>Fix {failedRows.length === 1 ? "this row" : "these rows"}</Button>}
        >
          <ul>
            {failedRows.map((row) => (
              <li
                key={row.rowIndex}
                className="flex flex-col gap-0.5 border-t border-line-faint py-3 first:border-t-0 first:pt-0 last:pb-0"
              >
                <span className="text-sm font-semibold text-ink">{row.name || row.email || `Row ${row.rowIndex}`}</span>
                <span className="text-[13px] text-ink-2">{row.error}</span>
              </li>
            ))}
          </ul>
        </DashboardCard>
      ) : null}
    </div>
  );
}
