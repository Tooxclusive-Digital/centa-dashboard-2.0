"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { formatDistanceToNow } from "date-fns";

import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { PencilIcon } from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import type { User } from "@/types/user.type";

import ApprovalTimingSettings from "./ApprovalTiming";
import DefaultManagerSettings from "./DefaultManager";
import SecurityHistoryPage from "./SecurityHistory";
import TwoFactorAuthToggle from "./TwoFactor";
import UsersAndRoleModal from "./UsersAndRoleModal";

const ROLE_DESCRIPTIONS = [
  ["Super admin", "Full access, including users, roles and system settings."],
  ["Admin", "Can manage users, assign roles and oversee HR and payroll."],
  ["HR manager", "Looks after employee records, hiring and HR tasks."],
  ["Payroll specialist", "Handles payroll, tax documents and salary payments."],
] as const;

function roleLabel(role: string) {
  if (role === "hr_manager") return "HR manager";
  if (role === "manager") return "Line manager";
  const words = (role ?? "").replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1) || "–";
}

export default function UsersAndRoles({ users }: { users: User[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const columns = useMemo<ColumnDef<User>[]>(
    () => [
      {
        id: "name",
        accessorFn: (user) => `${user.first_name} ${user.last_name}`,
        header: ({ column }) => <SortHeader column={column} label="User" />,
        cell: ({ row }) => {
          const name = `${row.original.first_name} ${row.original.last_name}`;
          return (
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatars name={name} src={row.original.avatar} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-medium capitalize text-ink">{name}</p>
                <p className="truncate text-[13px] text-ink-3">{row.original.email}</p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "role",
        header: ({ column }) => <SortHeader column={column} label="Role" />,
        cell: ({ row }) => roleLabel(row.original.role),
      },
      {
        accessorKey: "lastLogin",
        header: "Last sign-in",
        cell: ({ row }) =>
          row.original.lastLogin ? (
            formatDistanceToNow(new Date(row.original.lastLogin), { addSuffix: true })
          ) : (
            <span className="text-ink-3">Never</span>
          ),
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
                onSelect: () => {
                  setEditing(row.original);
                  setIsOpen(true);
                },
              },
            ]}
          />
        ),
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader title="Team and security" description="Who can use Centa and how they sign in.">
        <Button
          onClick={() => {
            setEditing(null);
            setIsOpen(true);
          }}
        >
          Invite user
        </Button>
      </PageHeader>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="roles">Roles</TabsTrigger>
          <TabsTrigger value="default-manager">Approvals</TabsTrigger>
          <TabsTrigger value="two-step">Two-step sign-in</TabsTrigger>
          <TabsTrigger value="history">Security history</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-0">
          <DataTable columns={columns} data={users} filterKey="name" filterPlaceholder="Search users" />
        </TabsContent>
        <TabsContent value="roles" className="mt-5">
          <DashboardCard title="Roles" className="max-w-[840px]">
            <dl>
              {ROLE_DESCRIPTIONS.map(([name, description]) => (
                <DetailRow key={name} label={name}>
                  <span className="font-normal text-ink-2">{description}</span>
                </DetailRow>
              ))}
            </dl>
          </DashboardCard>
        </TabsContent>
        <TabsContent value="default-manager" className="mt-5 flex flex-col gap-5">
          <DefaultManagerSettings />
          <ApprovalTimingSettings />
        </TabsContent>
        <TabsContent value="two-step" className="mt-5">
          <TwoFactorAuthToggle />
        </TabsContent>
        <TabsContent value="history" className="mt-0">
          <SecurityHistoryPage />
        </TabsContent>
      </Tabs>

      <UsersAndRoleModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        isEditing={Boolean(editing)}
        user={editing}
      />
    </>
  );
}
