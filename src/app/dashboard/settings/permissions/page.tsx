/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import FormError from "@/shared/ui/form-error";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { cn } from "@/lib/utils";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

export default function PermissionManagementPage() {
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [localRolePermissions, setLocalRolePermissions] = useState<
    Record<string, string[]>
  >({});
  const { data: session, status } = useSession();
  const axiosInstance = useAxiosAuth();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // A background refetch must not throw away unsaved ticks.
  const [dirty, setDirty] = useState(false);

  const fetchPermissionSettings = async () => {
    const res = await axiosInstance.get("/api/permissions/company-all");
    return res.data.data;
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["permissions"],
    queryFn: fetchPermissionSettings,
    enabled: !!session?.backendTokens?.accessToken,
    refetchOnMount: true,
  });

  useEffect(() => {
    if (data && !dirty) {
      setLocalRolePermissions(data.rolePermissions);
      if (!selectedRole) {
        const firstRole = data.roles[0]?.id || null;
        setSelectedRole(firstRole);
      }
    }
  }, [data]);

  const handleTogglePermission = (permId: string, checked: boolean) => {
    if (!selectedRole) return;
    setDirty(true);

    setLocalRolePermissions((prev) => {
      const currentPerms = new Set(prev[selectedRole] ?? []);
      if (checked) {
        currentPerms.add(permId);
      } else {
        currentPerms.delete(permId);
      }
      return { ...prev, [selectedRole]: Array.from(currentPerms) };
    });
  };

  const submitPermissions = useUpdateMutation({
    endpoint: "/api/permissions",
    successMessage: "Permissions saved",
    refetchKey: "permissions",
    onSuccess: () => {
      setIsSubmitting(false);
      setDirty(false);
      setError(null);
    },
    onError: () => {
      setIsSubmitting(false);
    },
  });

  const handleSave = async () => {
    setIsSubmitting(true);
    await submitPermissions(
      { rolePermissions: localRolePermissions },
      setError,
    );
  };

  if (status === "loading" || isLoading) return <Skeleton className="h-[520px] rounded-[20px]" />;
  if (isError || !data) return <LoadError message="Permissions didn’t load." onRetry={() => refetch()} />;

  const { roles, permissions } = data;

  function formatRoleName(name: string): string {
    return name
      .split("_")
      .join(" ")
      .replace(/^./, (c) => c.toUpperCase());
  }

  function groupPermissions(permissions: { id: string; key: string }[]) {
    const grouped: Record<
      string,
      { id: string; key: string; label: string }[]
    > = {};

    for (const perm of permissions) {
      const [moduleRaw, ...rest] = perm.key.split(".");
      const moduleName = moduleRaw
        .replace(/_/g, " ")
        .replace(/^./, (c) => c.toUpperCase());
      const label = rest
        .map((part) => part.replace(/_/g, " "))
        .join(": ")
        .replace(/^./, (c) => c.toUpperCase());

      if (!grouped[moduleName]) grouped[moduleName] = [];
      grouped[moduleName].push({ id: perm.id, key: perm.key, label });
    }

    return grouped;
  }

  const groupedPermissions = groupPermissions(permissions);

  return (
    <>
      <PageHeader title="Permissions" description="What each role is allowed to do.">
        <Button onClick={handleSave} isLoading={isSubmitting}>
          Save changes
        </Button>
      </PageHeader>
      {error ? <FormError message={error} /> : null}

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12">
        <DashboardCard title="Roles" className="xl:col-span-3">
          <ul className="-mx-1 flex flex-col gap-0.5">
            {roles.map((role: { id: string; name: string }) => (
              <li key={role.id}>
                <button
                  type="button"
                  aria-current={selectedRole === role.id ? "true" : undefined}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    "w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors",
                    selectedRole === role.id ? "bg-primary-soft text-primary" : "text-ink hover:bg-[#F8FAFB]",
                    focusRing,
                  )}
                >
                  {formatRoleName(role.name)}
                </button>
              </li>
            ))}
          </ul>
        </DashboardCard>

        <div className="flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-9">
          {selectedRole ? (
            Object.entries(groupedPermissions).map(([moduleName, perms]) => (
              <DashboardCard key={moduleName} title={moduleName}>
                <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                  {perms.map((perm) => (
                    <label key={perm.id} className="flex cursor-pointer items-start gap-2.5 text-sm text-ink">
                      <Checkbox
                        id={perm.id}
                        className="mt-0.5"
                        checked={localRolePermissions[selectedRole]?.includes(perm.id) ?? false}
                        onCheckedChange={(value) => handleTogglePermission(perm.id, Boolean(value))}
                      />
                      {perm.label}
                    </label>
                  ))}
                </div>
              </DashboardCard>
            ))
          ) : (
            <DashboardCard title="Permissions">
              <EmptyNote>Choose a role to edit.</EmptyNote>
            </DashboardCard>
          )}
        </div>
      </div>
    </>
  );
}
