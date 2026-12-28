"use client";

import { use } from "react";

import { useOfficeLocations } from "@/features/company/offices/hooks/use-office-locations";
import { LocationForm } from "@/features/company/offices/ui/LocationForm";
import { FormPageFallback } from "@/shared/ui/form-page";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { officeLocations, isLoadingOfficeLocations, refetchOfficeLocations } = useOfficeLocations();
  const location = officeLocations?.find((office) => office.id === id);

  if (!location) {
    return (
      <FormPageFallback
        backHref="/dashboard/org/structure/offices"
        backLabel="Back to offices"
        isPending={isLoadingOfficeLocations}
        message="This office wasn’t found."
        onRetry={() => refetchOfficeLocations()}
      />
    );
  }
  return <LocationForm key={location.id} location={location} />;
}
