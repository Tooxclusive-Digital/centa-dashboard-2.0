"use client";

import { useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";

import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { FilterPills } from "@/shared/ui/filter-pills";
import { PencilIcon, PlusIcon, TrashIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { formatCurrency } from "@/shared/utils/formatCurrency";

import { benefitTypes } from "../config/benefit.constants";
import { useBenefitGroups } from "../hooks/use-benefit-groups";
import { useBenefitPlans } from "../hooks/use-benefit-plans";
import { BenefitsGroupColumns } from "./BenefitsGroupColumns";

type Plan = {
  id: string;
  name: string;
  category: string;
  description?: string;
  cost?: Record<string, string | number>;
};

const columns: ColumnDef<Plan>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Plan" />,
    cell: ({ row }) => <span className="font-medium text-ink">{row.original.name}</span>,
  },
  {
    accessorKey: "category",
    header: ({ column }) => <SortHeader column={column} label="Category" />,
  },
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }) => (
      <div className="max-w-[320px] truncate text-ink-2">{row.original.description || "–"}</div>
    ),
  },
  {
    id: "coverage",
    header: "Coverage",
    cell: ({ row }) => {
      const tiers = Object.entries(row.original.cost ?? {});
      if (!tiers.length) return "–";
      return (
        <ul className="whitespace-nowrap text-ink-2">
          {tiers.map(([label, amount]) => (
            <li key={label}>
              {label}: <span className="tabular-nums">{formatCurrency(Number(amount))}</span>
            </li>
          ))}
        </ul>
      );
    },
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          {
            label: "Edit",
            icon: PencilIcon,
            href: `/dashboard/benefits/${row.original.id}/edit`,
          },
          {
            label: "Delete",
            icon: TrashIcon,
            destructive: true,
            host: <DeleteIconDialog itemId={row.original.id} type="benefits" />,
          },
        ]}
      />
    ),
  },
];

export function BenefitsContainer() {
  const [activeTab, setActiveTab] = useState("plans");
  const [filter, setFilter] = useState("all");

  const { plans, isLoadingBenefits, isErrorBenefits, refetchBenefits } = useBenefitPlans();
  const { groups, isLoadingGroups, isErrorGroups, refetchGroups } = useBenefitGroups();
  const allPlans = plans as Plan[];

  const usedCategories = benefitTypes.filter((type) => allPlans.some((plan) => plan.category === type));
  const activeFilter = usedCategories.some((type) => type === filter) ? filter : "all";
  const rows = activeFilter === "all" ? allPlans : allPlans.filter((plan) => plan.category === activeFilter);
  const hasGroups = groups.length > 0;

  return (
    <>
      <PageHeader title="Benefits" description="Plans and perks for your employees.">
        {activeTab === "plans" ? (
          hasGroups ? (
            <Button asChild>
              <Link href="/dashboard/benefits/new">
                <PlusIcon />
                Add benefit
              </Link>
            </Button>
          ) : (
            <Button disabled>
              <PlusIcon />
              Add benefit
            </Button>
          )
        ) : (
          <Button asChild>
            <Link href="/dashboard/benefits/groups/new">
              <PlusIcon />
              New group
            </Link>
          </Button>
        )}
      </PageHeader>

      {isLoadingBenefits || isLoadingGroups ? (
        <Skeleton className="h-[360px] rounded-2xl" />
      ) : isErrorBenefits || isErrorGroups ? (
        <LoadError
          message="Benefits didn’t load."
          onRetry={() => {
            refetchBenefits();
            refetchGroups();
          }}
        />
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="plans">Plans</TabsTrigger>
            <TabsTrigger value="groups">Groups</TabsTrigger>
          </TabsList>

          <TabsContent value="plans" className="mt-0">
            {allPlans.length === 0 ? (
              <div className="mt-5">
                <DashboardCard title="No benefit plans yet">
                  <EmptyNote>
                    {hasGroups
                      ? "Use Add benefit to create your first plan."
                      : "Plans belong to a group. Open the Groups tab and create one first."}
                  </EmptyNote>
                </DashboardCard>
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={rows}
                filterKey="name"
                filterPlaceholder="Search plans"
                toolbarLeft={
                  usedCategories.length > 1 ? (
                    <FilterPills
                      label="Filter by category"
                      value={activeFilter}
                      onChange={setFilter}
                      options={[
                        { value: "all", label: "All" },
                        ...usedCategories.map((type) => ({ value: type, label: type })),
                      ]}
                    />
                  ) : undefined
                }
              />
            )}
          </TabsContent>

          <TabsContent value="groups" className="mt-0">
            <DataTable columns={BenefitsGroupColumns} data={groups} filterKey="name" filterPlaceholder="Search groups" />
          </TabsContent>
        </Tabs>
      )}

    </>
  );
}
