"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { JSX, useState } from "react";
import { Button } from "@/shared/ui/button";
import PageHeader from "@/shared/ui/page-header";
import { FaCheckSquare, FaListAlt, FaTags } from "react-icons/fa";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { PlusIcon } from "@/shared/ui/icons";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/shared/ui/data-table";
import OffboardingConfigModal from "./_components/OffboardingConfigModal";
import { dueLabel } from "@/app/dashboard/employees/offboarding/_components/offboarding-dates";
import { useQuery } from "@tanstack/react-query";
import Loading from "@/shared/ui/loading";
import { isAxiosError } from "axios";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

type Item = {
  id: string;
  name: string;
  description?: string;
  isGlobal: boolean;
  companyId: string | null;
  isAssetReturnStep?: boolean;
  assignee?: "hr" | "manager";
  dueOffsetDays?: number | null;
};

const sidebarItems: {
  key: "types" | "reasons" | "checklist";
  label: string;
  icon: JSX.Element;
}[] = [
  {
    key: "checklist",
    label: "Termination Checklist",
    icon: <FaCheckSquare className="mr-2 " />,
  },
  {
    key: "types",
    label: "Termination Types",
    icon: <FaTags className="mr-2 " />,
  },
  {
    key: "reasons",
    label: "Termination Reasons",
    icon: <FaListAlt className="mr-2" />,
  },
];

const ADD_LABELS: Record<"types" | "reasons" | "checklist", string> = {
  checklist: "Add checklist item",
  types: "Add termination type",
  reasons: "Add reason",
};

export default function TerminationConfigPage() {
  const [activeTab, setActiveTab] = useState<"types" | "reasons" | "checklist">(
    "types",
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState<Item | null>(null);

  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();

  const fetchOffboardingConfig = async () => {
    try {
      const res = await axiosInstance.get("/api/offboarding-config");
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return [];
      }
      return [];
    }
  };

  type OffboardingConfig = {
    types: Item[];
    reasons: Item[];
    checklist: Item[];
  };

  const { data, isLoading, isError } = useQuery<OffboardingConfig>({
    queryKey: ["offboarding-config", activeTab],
    queryFn: fetchOffboardingConfig,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  if (isLoading) return <Loading />;
  if (isError) return <p>Error loading data</p>;

  const handleAddClick = () => {
    setEditData(null);
    setModalOpen(true);
  };

  const handleEditClick = (item: Item) => {
    setEditData(item);
    setModalOpen(true);
  };

  const renderList = () => {
    const list = data ? data[activeTab] : [];

    const baseColumns: ColumnDef<Item>[] = [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <div className="flex items-center gap-2 py-2.5">
            <span className="font-medium text-md">{row.original.name}</span>
            {row.original.isGlobal ? (
              <span className="rounded-full bg-fill px-2 py-0.5 text-[11.5px] font-semibold text-ink-2">
                Default
              </span>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <div className="text-sm text-muted-foreground">
            {row.original.description || "-"}
          </div>
        ),
      },
    ];

    const checklistColumns: ColumnDef<Item>[] = [
      {
        id: "owner",
        header: "Done by",
        cell: ({ row }) => (
          <span className="text-sm">
            {row.original.assignee === "manager" ? "Line manager" : "HR"}
          </span>
        ),
      },
      {
        id: "due",
        header: "Due",
        cell: ({ row }) => (
          <span className="text-sm text-ink-2">{dueLabel(row.original.dueOffsetDays)}</span>
        ),
      },
      {
        id: "assetReturn",
        header: "Asset Step",
        cell: ({ row }) =>
          row.original.isAssetReturnStep ? (
            <span className="text-xs text-warning-ink font-semibold">Yes</span>
          ) : (
            "-"
          ),
      },
    ];

    const metaColumns: ColumnDef<Item>[] = [
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <RowActions
              actions={[
                { label: "Edit", icon: PencilIcon, disabled: item.isGlobal, onSelect: () => handleEditClick(item) },
                !item.isGlobal && { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteIconDialog itemId={item.id} type={activeTab} /> },
              ]}
            />
          );
        },
      },
    ];

    // Combine columns conditionally
    const columns: ColumnDef<Item>[] =
      activeTab === "checklist"
        ? [...baseColumns, ...checklistColumns, ...metaColumns]
        : [...baseColumns, ...metaColumns];

    return <DataTable columns={columns} data={list} />;
  };

  return (
    <section>
      <PageHeader title="Termination Configuration">
        {/* The action follows the section chosen on the left. */}
        <Button onClick={handleAddClick}>
          <PlusIcon />
          {ADD_LABELS[activeTab]}
        </Button>
      </PageHeader>

      <div className="mt-8 flex flex-col gap-6 lg:flex-row">
        {/* Sidebar */}
        <div className="w-full space-y-4 lg:mt-16 lg:w-[28%]">
          <ul className="space-y-3">
            {sidebarItems.map((tab) => (
              <li key={tab.key}>
                <button
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border p-4 text-left text-sm font-medium transition-colors ${
                    activeTab === tab.key
                      ? "border-transparent bg-primary-soft font-semibold text-primary"
                      : "border-line-soft bg-white text-ink hover:bg-tint"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Panel */}
        <div className="flex-1">
          <h2 className="mb-4 text-lg font-semibold capitalize">{activeTab}</h2>
          {renderList()}
        </div>
      </div>
      <OffboardingConfigModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditData(null);
        }}
        activeTab={activeTab}
        data={editData ?? undefined}
        isEditing={!!editData}
      />
    </section>
  );
}
