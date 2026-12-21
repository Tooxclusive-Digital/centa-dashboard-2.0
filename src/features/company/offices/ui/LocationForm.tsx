"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

import { DashboardCard } from "@/shared/ui/dashboard-card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormPage } from "@/shared/ui/form-page";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { NIGERIAN_STATES } from "../config/state.data";
import { useLocationForm, type LocationRecord } from "../hooks/use-location-form";

const DynamicMap = dynamic(() => import("./MapComponent"), { ssr: false });

const LIST = "/dashboard/org/structure/offices";
const FORM_ID = "location-form";

export function LocationForm({ location }: { location?: LocationRecord }) {
  const router = useRouter();
  const { form, coords, setCoords, error, onSubmit } = useLocationForm({
    location,
    onDone: () => router.push(LIST),
  });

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
      <Form {...form}>
        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)}>
          <DashboardCard title="Details">
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  name="name"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="locationType"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="OFFICE">Office</SelectItem>
                          <SelectItem value="HOME">Home</SelectItem>
                          <SelectItem value="REMOTE">Remote</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                name="street"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Address</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="No 2 Lekki Phase 1" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  name="city"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="state"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value ?? ""}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a state" />
                        </SelectTrigger>
                        <SelectContent>
                          {NIGERIAN_STATES.map((state) => (
                            <SelectItem key={state} value={state}>
                              {state}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="country"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="postalCode"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Postal code</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} placeholder="100001" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </DashboardCard>
        </form>
      </Form>

      <DashboardCard title="Map position" description="Used to check people clock in from the right place.">
        <div className="relative z-0 h-[340px] overflow-hidden rounded-xl">
          <DynamicMap coords={coords} setCoords={setCoords} />
        </div>
        <p className="text-[13px] tabular-nums text-ink-3">
          {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
        </p>
      </DashboardCard>
    </FormPage>
  );
}
