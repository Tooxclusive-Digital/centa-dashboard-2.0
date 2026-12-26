"use client";

import type { EmployeeRecord } from "@/app/dashboard/employees/_components/employee-record.type";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { FiBriefcase, FiCreditCard, FiFileText, FiLink, FiUser } from "react-icons/fi";

import { CompensationCard } from "@/app/dashboard/employees/_components/jobs/CompensationCard";
import { EmploymentDetailsCard } from "@/app/dashboard/employees/_components/jobs/EmploymentDetailsCard";
import { FinancialsCard } from "@/app/dashboard/employees/_components/jobs/FinancialsCard";
import PayslipDetailsTable from "@/app/dashboard/employees/_components/PayslipDetails";
import { CertificationsCard } from "@/app/dashboard/employees/_components/personal/CertificationsCard";
import { FamilyCard } from "@/app/dashboard/employees/_components/personal/FamilyCard";
import { HistoryCard } from "@/app/dashboard/employees/_components/personal/HistoryCard";
import { ProfileCard } from "@/app/dashboard/employees/_components/personal/ProfileCard";
import { OrgChartView } from "@/features/company/org-chart/ui/org-chart-view";
import { BirthdayPrivacyCard, ShoutoutsCard } from "@/features/feed/ui/profile-cards";
import { MyConnections } from "@/features/integrations/ui/my-connections";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

function useEmployeeSection(employeeId: string, sections: string, enabled: boolean) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["employee", employeeId, sections],
    enabled: enabled && !!employeeId,
    queryFn: async () => {
      const res = await axios.get(`/api/employees/${employeeId}/full`, {
        params: { sections },
      });
      return res.data.data.data as Record<string, unknown>;
    },
  });
}

const TabSkeleton = () => <Skeleton className="h-[320px] rounded-[20px]" />;

const EDIT_BASE = "/ess/profile";

/** The dashboard's employee page, as the employee sees their own record. */
export default function MyProfilePage() {
  return (
    <React.Suspense fallback={<TabSkeleton />}>
      <MyProfile />
    </React.Suspense>
  );
}

function MyProfile() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const [tab, setTab] = React.useState(searchParams.get("tab") ?? "personal");

  const employeeId = session?.employeeId ?? session?.user?.id ?? "";
  const signedIn = Boolean(session?.backendTokens?.accessToken);

  const personalQ = useEmployeeSection(
    employeeId,
    "core,profile,history,dependents,certifications",
    signedIn,
  );
  const jobQ = useEmployeeSection(
    employeeId,
    "compensation,finance",
    signedIn && !!personalQ.data && tab === "job",
  );
  const payrollQ = useEmployeeSection(
    employeeId,
    "payslip",
    signedIn && !!personalQ.data && tab === "payroll",
  );

  if (personalQ.isPending) {
    return (
      <>
        <Skeleton className="h-10 w-64" />
        <TabSkeleton />
      </>
    );
  }
  if (!personalQ.data) {
    return <LoadError message="Your profile didn’t load." onRetry={() => personalQ.refetch()} />;
  }

  const data = {
    ...personalQ.data,
    ...(jobQ.data || {}),
    ...(payrollQ.data || {}),
  } as EmployeeRecord;

  const fullName = [data.core?.firstName, data.core?.lastName].filter(Boolean).join(" ");

  return (
    <>
      <PageHeader
        title={fullName || "My profile"}
        description={
          data.core?.employeeNumber
            ? `Employee ID ${data.core.employeeNumber}`
            : undefined
        }
      />

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="personal" icon={<FiUser size={16} />}>
            Personal
          </TabsTrigger>
          <TabsTrigger value="job" icon={<FiBriefcase size={16} />}>
            Employment
          </TabsTrigger>
          <TabsTrigger value="payroll" icon={<FiCreditCard size={16} />}>
            Payroll
          </TabsTrigger>
          <TabsTrigger value="org-chart" icon={<FiFileText size={16} />}>
            Org chart
          </TabsTrigger>
          <TabsTrigger value="connections" icon={<FiLink size={16} />}>
            Connections
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="space-y-6">
          <ProfileCard
            profile={data.profile}
            core={data.core}
            avatarUrl={data.avatarUrl ?? data.core?.avatarUrl}
            selfService
            editBase={EDIT_BASE}
          />
          <HistoryCard history={data.history} employeeId={employeeId} editBase={EDIT_BASE} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FamilyCard family={data.dependents} employeeId={employeeId} editBase={EDIT_BASE} />
            <CertificationsCard
              certifications={data.certifications}
              employeeId={employeeId}
              editBase={EDIT_BASE}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ShoutoutsCard employeeId={employeeId} selfService />
            <BirthdayPrivacyCard />
          </div>
        </TabsContent>

        <TabsContent value="job" className="space-y-6">
          {jobQ.isPending ? (
            <TabSkeleton />
          ) : !jobQ.data ? (
            <LoadError
              message="Your employment details didn’t load."
              onRetry={() => jobQ.refetch()}
            />
          ) : (
            <>
              <EmploymentDetailsCard details={data.core} employeeId={employeeId} selfService />
              <div className="grid gap-4 md:grid-cols-2">
                <CompensationCard
                  compensations={data.compensation}
                  employeeId={employeeId}
                  readOnly
                />
                <FinancialsCard
                  financials={data.finance}
                  employeeId={employeeId}
                  editBase={EDIT_BASE}
                />
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="payroll">
          {payrollQ.isPending ? (
            <TabSkeleton />
          ) : (
            <PayslipDetailsTable payslipSummary={data.payslipSummary} />
          )}
        </TabsContent>

        <TabsContent value="connections">
          <MyConnections className="flex max-w-[840px] flex-col gap-4 sm:gap-5" />
        </TabsContent>

        <TabsContent value="org-chart">
          <div className="flex flex-col gap-4">
            <OrgChartView selfService embedded />
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
