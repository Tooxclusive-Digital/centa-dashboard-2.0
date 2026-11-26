"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { isAxiosError } from "@/lib/axios";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import EmptyState from "@/shared/ui/empty-state";
import { OffboardingSession } from "@/types/offboarding/offboarding.type";
import OffboardingEmployeesTable from "./_components/OffboardingTable";
import { BiLogOutCircle } from "react-icons/bi";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { SettingsIcon } from "@/shared/ui/icons";

export default function OffboardingPage() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const fetchOffboardingSessions = async () => {
    try {
      const res = await axios.get("/api/offboarding");
      return res.data.data as OffboardingSession[];
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return [];
      }
      return [];
    }
  };

  const { data, isLoading, isError } = useQuery<OffboardingSession[]>({
    queryKey: ["offboarding-sessions"],
    queryFn: fetchOffboardingSessions,
    enabled: !!session?.backendTokens?.accessToken,
  });

  if (isLoading) return <Loading />;
  if (isError) return <p>Error loading offboarding sessions</p>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <PageHeader
          title="Offboarding"
          description="Everyone leaving or recently gone. Open someone to work through their tasks."
        >
          <Button variant="outline" asChild>
            <Link href="/dashboard/employees/offboarding-process">
              <SettingsIcon />
              Offboarding settings
            </Link>
          </Button>
        </PageHeader>
      </div>

      {data?.length === 0 ? (
        <div className="flex min-h-[70vh] items-center justify-center">
          <EmptyState
            title="No one is leaving"
            description="Start an offboarding from the person’s profile, with Terminate."
            icon={<BiLogOutCircle />}
          />
        </div>
      ) : (
        <OffboardingEmployeesTable data={data} />
      )}
    </div>
  );
}
