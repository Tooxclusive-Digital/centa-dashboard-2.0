"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { OfferLetter } from "@/types/offer.type";

import OfferLettersTable from "./_components/OfferLettersTable";

export default function OfferPage() {
  const { data: offers, isPending, refetch } = useReport<OfferLetter[]>(["offers"], "/api/offers");

  return (
    <>
      <PageHeader title="Offers" description="Offer letters and where each one stands." />
      {isPending ? (
        <Skeleton className="h-[360px] rounded-2xl" />
      ) : !offers ? (
        <LoadError message="Offers didn’t load." onRetry={() => refetch()} />
      ) : offers.length === 0 ? (
        <DashboardCard title="No offers yet">
          <EmptyNote>Move a candidate to an offer stage to create one.</EmptyNote>
        </DashboardCard>
      ) : (
        <div className="-mt-5">
          <OfferLettersTable data={offers} />
        </div>
      )}
    </>
  );
}
