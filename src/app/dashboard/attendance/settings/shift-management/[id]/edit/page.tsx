"use client";

import { use } from "react";

import { useShiftsQuery } from "@/features/attendance/settings/shifts/hooks/use-shifts-query";
import { ShiftFormPage } from "@/features/attendance/settings/shifts/ui/shift-form";
import { FormPageFallback } from "@/shared/ui/form-page";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isPending, refetch } = useShiftsQuery();
  const shift = data?.find((item) => item.id === id);

  if (!shift) {
    return (
      <FormPageFallback
        backHref="/dashboard/attendance/settings/shift-management"
        backLabel="Back to shifts"
        isPending={isPending}
        message="This shift wasn’t found."
        onRetry={() => refetch()}
      />
    );
  }
  return <ShiftFormPage key={shift.id} isEditing initialData={shift} id={shift.id} />;
}
