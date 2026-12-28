"use client";

import { Row } from "@tanstack/react-table";
import { EyeIcon, PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions, type RowAction } from "@/shared/ui/row-actions";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import GroupModal from "@/app/dashboard/payroll/settings/pay-groups/_components/GroupModal";
import DepartmentModal from "@/features/company/departments/ui/DepartmentModal";
import JobRoleModal from "@/features/company/job-roles/ui/JobRoleModal";

interface DataTableRowActionsProps<TData> {
  row: Row<TData>;
  basePath: string;
  getId: (data: TData) => string | undefined;
  getName?: (data: TData) => string;
  getDescription?: (data: TData) => string;
  getLevel?: (data: TData) => string;
  getHeadId?: (data: TData) => string | undefined;
  /** Actions that come before the built-in ones (e.g. a hosted Edit modal). */
  extraActions?: RowAction[];
}

const DataTableRowActions = <TData,>({
  row,
  basePath,
  getId,
  getName,
  getDescription,
  getLevel,
  getHeadId,
  extraActions = [],
}: DataTableRowActionsProps<TData>) => {
  const router = useRouter();

  // Get the ID of the row
  const id = getId(row.original);
  const name = getName ? getName(row.original) : "";
  const description = getDescription ? getDescription(row.original) : "";
  const level = getLevel ? getLevel(row.original) : "";

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDepartmentOpen, setIsDepartmentOpen] = React.useState(false);
  const [isJobRoleOpen, setIsJobRoleOpen] = React.useState(false);

  const deleteDepartment = useDeleteMutation({
    endpoint: `/api/department/${id}`,
    refetchKey: "departments",
  });

  const deleteGroup = useDeleteMutation({
    endpoint: `/api/pay-groups/${id}`,
    refetchKey: "pay-group",
  });

  const deleteJobRole = useDeleteMutation({
    endpoint: `/api/job-roles/${id}`,
    refetchKey: "job-roles",
  });

  const deleteLeaveType = useDeleteMutation({
    endpoint: `/api/leave-types/${id}`,
    refetchKey: "leave-types",
  });

  const deleteLeavePolicy = useDeleteMutation({
    endpoint: `/api/leave-policy/${id}`,
    refetchKey: "leave-policies",
  });

  /** Deletes the row; the confirm stays open if it fails. */
  const deleteItem = async () => {
    if (basePath === "departments") return deleteDepartment();
    if (basePath === "groups") return deleteGroup();
    if (basePath === "job-roles") return deleteJobRole();
    if (basePath === "leave-types") return deleteLeaveType();
    if (basePath === "leave-policies") return deleteLeavePolicy();
  };

  const viewItem = () => {
    if (basePath === "employees") {
      router.push(`/dashboard/${basePath}/${id}`);
    } else if (basePath === "departments") {
      setIsDepartmentOpen(true);
    } else if (basePath === "job-roles") {
      setIsJobRoleOpen(true);
    }
  };

  const actions: (RowAction | false)[] = [
    ...extraActions,
    basePath === "employees" && {
      label: "View profile",
      icon: EyeIcon,
      onSelect: viewItem,
    },
    (basePath === "departments" || basePath === "job-roles") && {
      label: "Edit",
      icon: PencilIcon,
      onSelect: viewItem,
    },
    basePath === "groups" && {
      label: "Edit",
      icon: PencilIcon,
      host: <GroupModal id={id} isEditing={true} name={name} />,
    },
    basePath !== "employees" && {
        label: "Delete",
        icon: TrashIcon,
        destructive: true,
        onSelect: () => setIsConfirmOpen(true),
      },
  ];

  return (
    <>
      <RowActions actions={actions} />

      {isDepartmentOpen && (
        <DepartmentModal
          isOpen={isDepartmentOpen}
          onClose={() => setIsDepartmentOpen(false)}
          id={id}
          isEditing={true}
          name={name}
          headId={getHeadId?.(row.original)}
        />
      )}

      {isJobRoleOpen && (
        <JobRoleModal
          isOpen={isJobRoleOpen}
          onClose={() => setIsJobRoleOpen(false)}
          id={id}
          isEditing={true}
          name={name}
          description={description}
          level={level}
        />
      )}

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title="Are you sure?"
        description="This action cannot be undone."
        onConfirm={deleteItem}
      />
    </>
  );
};

export default DataTableRowActions;
