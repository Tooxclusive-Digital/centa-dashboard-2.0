"use client";

import { Button } from "@/shared/ui/button";
import Link from "next/link";
import { UserPlusIcon } from "@/shared/ui/icons";
import { isAxiosError } from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import React from "react";
import PageHeader from "@/shared/ui/page-header";
import OnboardingEmployeesTable from "./_components/OnboardingEmployeesTable";
import Loading from "@/shared/ui/loading";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { OnboardingEmployee } from "@/types/onboarding/onboarding.type";
import EmptyState from "@/shared/ui/empty-state";
import { HiUserPlus } from "react-icons/hi2";

const OnboardingPage = () => {
  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();

  const fetchEmployeesOnboarding = async () => {
    try {
      const res = await axiosInstance.get("/api/onboarding/employees");
      return res.data.data as OnboardingEmployee[];
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return [];
      }
      return [];
    }
  };

  const { data, isLoading, isError } = useQuery<OnboardingEmployee[]>({
    queryKey: ["onboarding-employees"],
    queryFn: fetchEmployeesOnboarding,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  if (isLoading) return <Loading />;
  if (isError) return <p>Error loading data</p>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <PageHeader
          title="Recent Onboardings"
          description="Manage your onboarding templates for new employees."
        >
          <Button asChild>
          <Link href="/dashboard/employees/onboarding/new">
            <UserPlusIcon />
            Send onboarding invite
          </Link>
        </Button>
        </PageHeader>
      </div>

      {/* Render the onboarding employees table or an empty state */}
      {data?.length === 0 ? (
        <div className="flex min-h-[70vh] items-center justify-center">
          <EmptyState
            title="No Active Onboarding"
            description="It seems like there are no onboarding employees at the moment. You can invite employees to start the onboarding process."
            icon={<HiUserPlus />}
          />
        </div>
      ) : (
        <OnboardingEmployeesTable data={data} />
      )}
    </div>
  );
};

export default OnboardingPage;
