"use client";

import { useRouter } from "next/navigation";

import { DashboardCard } from "@/shared/ui/dashboard-card";
import { Form } from "@/shared/ui/form";
import { FormPage } from "@/shared/ui/form-page";
import type { officeLocation } from "@/types/location.type";

import { useLocationForm } from "../hooks/use-location-form";
import { LocationFields } from "./location-fields";
import { OfficePosition } from "./office-position";

const LIST = "/dashboard/org/structure/offices";
const FORM_ID = "location-form";

export function LocationForm({ location }: { location?: officeLocation }) {
  const router = useRouter();
  const { form, pin, pinError, positionRef, placePin, pickPlace, google, dropGoogle, error, submit } =
    useLocationForm({ location, onDone: () => router.push(LIST) });

  return (
    <FormPage
      backHref={LIST}
      backLabel="Back to offices"
      title={location ? "Edit office" : "New office"}
      formId={FORM_ID}
      submitLabel={location ? "Save changes" : "Add office"}
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <DashboardCard title="Details">
        <Form {...form}>
          <form id={FORM_ID} onSubmit={submit}>
            <LocationFields google={google} onPick={pickPlace} />
          </form>
        </Form>
      </DashboardCard>
      <div ref={positionRef}>
        <DashboardCard title="Map position" description="Used to check people clock in from the right place.">
          <OfficePosition
            pin={pin}
            onPin={placePin}
            google={google}
            onGoogleUnavailable={dropGoogle}
            error={pinError}
          />
        </DashboardCard>
      </div>
    </FormPage>
  );
}
