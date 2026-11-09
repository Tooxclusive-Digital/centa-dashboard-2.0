"use client";

import { useState } from "react";
import Link from "next/link";
import { LuImport } from "react-icons/lu";

import BulkUploadModal from "@/shared/ui/bulk-upload-modal";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { useLeavePolicies } from "../hooks/use-leave-policies";
import { useLeaveTypes } from "../hooks/use-leave-types";
import { LeavePoliciesColumns } from "./LeavePoliciesColumns";
import LeaveTypeModal from "./LeaveTypeModal";
import { LeaveTypesColumns } from "./leaveTypesColumns";

export const LeavePolicyClient = () => {
  const [activeTab, setActiveTab] = useState("types");
  const [importing, setImporting] = useState<"types" | "policies" | null>(null);

  const policies = useLeavePolicies();
  const types = useLeaveTypes();
  const failed = !policies.isPending && !types.isPending && (!policies.data || !types.data);

  return (
    <>
      <PageHeader title="Leave types and policies" description="What leave people can take, and how it builds up.">
        <Button variant="outline" onClick={() => setImporting(activeTab === "types" ? "types" : "policies")}>
          <LuImport />
          Import
        </Button>
        {activeTab === "types" ? (
          <LeaveTypeModal />
        ) : (
          <Button asChild>
            <Link href="/dashboard/leave/settings/types-policies/policies/new">
              <PlusIcon />
              Add policy
            </Link>
          </Button>
        )}
      </PageHeader>

      {policies.isPending || types.isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : failed ? (
        <LoadError
          message="Leave types and policies didn’t load."
          onRetry={() => {
            policies.refetch();
            types.refetch();
          }}
        />
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="types">Types</TabsTrigger>
            <TabsTrigger value="policies">Policies</TabsTrigger>
          </TabsList>
          <TabsContent value="types" className="mt-0">
            <DataTable columns={LeaveTypesColumns} data={types.data} />
          </TabsContent>
          <TabsContent value="policies" className="mt-0">
            <DataTable columns={LeavePoliciesColumns} data={policies.data} />
          </TabsContent>
        </Tabs>
      )}

      <BulkUploadModal
        isOpen={importing === "types"}
        onClose={() => setImporting(null)}
        title="Import leave types"
        endpoint="/api/leave-types/bulk"
        refetchKey="leave-types"
        successMessage="Leave types added"
        exampleDownloadHref="https://res.cloudinary.com/dw1ltt9iz/raw/upload/v1757585676/leave_types_dvrkjq.xlsx"
        exampleDownloadLabel=""
      />

      <BulkUploadModal
        isOpen={importing === "policies"}
        onClose={() => setImporting(null)}
        title="Import leave policies"
        endpoint="/api/leave-policy/bulk"
        refetchKey="leave-policies"
        successMessage="Leave policies added"
        exampleDownloadHref="https://res.cloudinary.com/dw1ltt9iz/raw/upload/v1757585677/leave_policies_j6l6pq.xlsx"
        exampleDownloadLabel=""
      />
    </>
  );
};
