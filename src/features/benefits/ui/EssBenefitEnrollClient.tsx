"use client";

import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useSession } from "next-auth/react";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import NavBackButton from "@/features/ess-layout/ui/NavBackButton";
import { BenefitPlan } from "@/types/benefits.type";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import BenefitPlanCard from "./BenefitPlanCard";

export default function EssBenefitEnrollClient() {
  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();
  const searchParams = useSearchParams();
  const category = searchParams.get("category");

  const {
    data: benefits = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["benefits"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      try {
        const res = await axiosInstance.get(`/api/benefit-plan`);
        return res.data.data;
      } catch (err) {
        if (isAxiosError(err)) return [];
        throw err;
      }
    },
  });

  const filtered = category
    ? benefits.filter((b: BenefitPlan) => b.category === category)
    : [];

  if (isLoading) return <Loading />;
  if (isError)
    return <p className="text-sm text-danger-ink">These plans didn’t load. Try again.</p>;

  if (!category) return <p className="text-sm text-ink-3">No category selected.</p>;

  if (filtered.length === 0)
    return (
      <>
        <NavBackButton href="/ess/benefits">Back to benefits</NavBackButton>
        <p className="text-sm text-ink-3">
          No benefit plans found in <strong>{category}</strong>.
        </p>
      </>
    );

  return (
    <>
      <NavBackButton href="/ess/benefits">Back to benefits</NavBackButton>
      <PageHeader
        title={`${category} plans`}
        description={`Choose from the available ${category?.toLowerCase()} plans below.`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {filtered.map((plan: BenefitPlan) => (
          <BenefitPlanCard key={plan.id} plan={plan} isEnrolled={false} />
        ))}
      </div>
    </>
  );
}
