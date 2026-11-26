"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import NotFoundSection from "@/shared/ui/not-found-section";

/**
 * The old second step. Offboardings now have their own page (where an
 * unconfirmed one is confirmed), so this sends old links there.
 */
export default function ContinueOffboarding() {
  const router = useRouter();
  const employeeId = useSearchParams().get("employeeId");
  const axios = useAxiosAuth();
  const { data: session } = useSession();

  const { data, isPending } = useQuery<{ id: string } | null>({
    queryKey: ["offboarding-current", employeeId],
    queryFn: async () =>
      (await axios.get(`/api/offboarding/employee/${employeeId}/current`)).data.data,
    enabled: Boolean(session?.backendTokens?.accessToken && employeeId),
  });

  useEffect(() => {
    if (data?.id) router.replace(`/dashboard/employees/offboarding/${data.id}`);
  }, [data, router]);

  if (!employeeId || (!isPending && !data)) {
    return (
      <NotFoundSection
        title="No offboarding in progress"
        description="There’s no offboarding in progress for this employee."
        buttonHref="/dashboard/employees/offboarding"
        buttonText="Go to offboarding"
      />
    );
  }
  return <Skeleton className="h-[320px] rounded-[20px]" />;
}
