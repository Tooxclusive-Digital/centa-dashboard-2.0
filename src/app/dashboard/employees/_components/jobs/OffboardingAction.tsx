"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { MdExitToApp } from "react-icons/md";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";

const LEFT = ["resigned", "terminated", "inactive"];

/**
 * Terminate, or View offboarding while one is under way. Nothing once
 * they've left.
 */
export function OffboardingAction({
  employeeId,
  employeeName,
  employmentStatus,
}: {
  employeeId: string;
  employeeName: string;
  employmentStatus?: string;
}) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const left = LEFT.includes(employmentStatus ?? "");

  const { data: current, isPending } = useQuery<{ id: string } | null>({
    queryKey: ["offboarding-current", employeeId],
    queryFn: async () =>
      (await axios.get(`/api/offboarding/employee/${employeeId}/current`)).data.data,
    enabled: Boolean(session?.backendTokens?.accessToken) && !left,
  });

  if (left || isPending) return null;

  return current ? (
    <Button variant="outline" asChild>
      <Link href={`/dashboard/employees/offboarding/${current.id}`}>
        <MdExitToApp />
        View offboarding
      </Link>
    </Button>
  ) : (
    <Button variant="destructive" asChild>
      <Link
        href={`/dashboard/employees/offboarding/begin?employeeId=${employeeId}&employeeName=${encodeURIComponent(employeeName)}`}
      >
        <MdExitToApp />
        Terminate
      </Link>
    </Button>
  );
}
