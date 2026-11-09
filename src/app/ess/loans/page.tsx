"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import EmptyState from "@/shared/ui/empty-state";
import { PlusIcon, WalletIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";
import { Loan } from "@/types/loans.type";

import { ActiveLoanCard } from "./_components/ActiveLoanCard";
import { SettledLoansTable } from "./_components/SettledLoansTable";

export default function LoansPage() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const employeeId = session?.employeeId ?? session?.user?.id;

  const {
    data: loans,
    isPending,
    refetch,
  } = useQuery<Loan[]>({
    queryKey: ["loans", employeeId],
    enabled: !!employeeId,
    queryFn: async () => {
      const res = await axios.get(`/api/salary-advance/employee/${employeeId}`);
      return res.data.data;
    },
  });

  const open = (loans ?? []).filter((loan) => loan.paymentStatus === "open");
  const settled = (loans ?? []).filter((loan) => loan.status === "paid");

  return (
    <>
      <PageHeader title="Salary advance" description="Your active advances and history.">
        <Button asChild>
          <Link href="/ess/loans/request">
            <PlusIcon />
            New request
          </Link>
        </Button>
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[280px] rounded-[20px]" />
      ) : !loans ? (
        <LoadError message="Your salary advances didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          {open.length > 0 ? (
            open.map((loan) => <ActiveLoanCard key={loan.loanId} loan={loan} />)
          ) : (
            <SectionCard>
              <EmptyState
                title="No active advances"
                description="You have no salary advances to repay at the moment."
                icon={<WalletIcon className="size-14" />}
              />
            </SectionCard>
          )}
          {settled.length > 0 ? <SettledLoansTable data={settled} /> : null}
        </>
      )}
    </>
  );
}
