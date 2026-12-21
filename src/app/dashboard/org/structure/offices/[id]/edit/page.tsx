"use client";

import { use, useMemo } from "react";

import { useOfficeLocations } from "@/features/company/offices/hooks/use-office-locations";
import { LocationForm } from "@/features/company/offices/ui/LocationForm";
import { FormPageFallback } from "@/shared/ui/form-page";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { officeLocations, isLoadingOfficeLocations, refetchOfficeLocations } = useOfficeLocations();
  const found = officeLocations?.find((location) => location.id === id);

  const location = useMemo(
    () =>
      found
        ? {
            id: found.id,
            name: found.name,
            country: found.country,
            city: found.city,
            state: found.state,
            street: found.street,
            postalCode: (found as { postalCode?: string }).postalCode,
            longitude: Number(found.longitude),
            latitude: Number(found.latitude),
            locationType: found.locationType as "OFFICE" | "HOME" | "REMOTE",
          }
        : undefined,
    [found],
  );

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
