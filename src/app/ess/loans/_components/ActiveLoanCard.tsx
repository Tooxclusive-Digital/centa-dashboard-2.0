import { addMonths, endOfMonth, format } from "date-fns";

import { HeroFigure } from "@/features/attendance/core/ui/day-hero";
import { BrandRing } from "@/shared/ui/brand-ring";
import { PANEL_CLASS, PanelBar } from "@/shared/ui/panel-meter";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { Loan } from "@/types/loans.type";

export function ActiveLoanCard({ loan }: { loan: Loan }) {
  const installment = Number(loan.preferredMonthlyPayment);
  const repaid = Number(loan.totalPaid);
  const amount = Number(loan.amount);
  const paidInstallments = installment > 0 ? Math.floor(repaid / installment) : 0;
  const percent = amount ? Math.min(Math.round((repaid / amount) * 100), 100) : 0;
  const nextDue = endOfMonth(addMonths(new Date(loan.createdAt), paidInstallments));

  return (
    <section aria-label={loan.name} className={cn(PANEL_CLASS, "gap-7")}>
      <BrandRing className="-bottom-[170px] -right-24 size-80 max-md:hidden" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="truncate text-sm font-medium text-panel-ink">
            {loan.name} · {loan.loanNumber}
          </span>
          <span className="font-display text-[36px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-cream sm:text-[48px]">
            {formatCurrency(amount)}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold capitalize text-cream">
          {loan.paymentStatus}
        </span>
      </div>

      <div className="relative flex max-w-[720px] flex-col gap-5">
        <div className="flex flex-col gap-2">
          <PanelBar label="Repaid" percent={percent} />
          <span className="text-sm text-panel-ink">{percent}% repaid</span>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          <HeroFigure
            label="Monthly"
            value={formatCurrency(installment)}
            hint={`${Math.max(loan.tenureMonths - paidInstallments, 0)} of ${loan.tenureMonths} left`}
          />
          <HeroFigure label="Repaid" value={formatCurrency(repaid)} />
          <HeroFigure label="Remaining" value={formatCurrency(Number(loan.outstandingBalance))} />
          <HeroFigure label="Next payment" value={format(nextDue, "d MMM")} />
        </div>
      </div>
    </section>
  );
}
