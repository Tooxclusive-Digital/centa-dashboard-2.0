"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import { NIGERIAN_STATES } from "../config/state.data";
import { isNigeria, type Address } from "../lib/address";
import type { Pin } from "../lib/position";
import type { LocationFormData } from "../schema/location.schema";
import { AddressField } from "./address-field";

function TextField({
  name,
  label,
  placeholder,
  required,
}: {
  name: keyof LocationFormData;
  label: string;
  placeholder?: string;
  required?: boolean;
}) {
  const { control } = useFormContext<LocationFormData>();
  return (
    <FormField
      name={name}
      control={control}
      render={({ field }) => (
        <FormItem>
          <FormLabel required={required}>{label}</FormLabel>
          <FormControl>
            <Input {...field} placeholder={placeholder} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** An office's name, type and address. With Google, the address finds itself and places the pin. */
export function LocationFields({
  google,
  onPick,
}: {
  google: boolean;
  onPick: (pin: Pin, address?: Address) => void;
}) {
  const { control } = useFormContext<LocationFormData>();
  const country = useWatch({ control, name: "country" });

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField name="name" label="Name" placeholder="Lekki office" required />
        <FormField
          name="locationType"
          control={control}
          render={({ field }) => (
            <FormItem>
              <FormLabel required>Type</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a type" />
                  </SelectTrigger>
                </FormControl>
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
      {google ? (
        <AddressField onPick={onPick} />
      ) : (
        <TextField name="street" label="Address" placeholder="12 Admiralty Way, Lekki Phase 1" required />
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField name="city" label="City" />
        {isNigeria(country) ? (
          <FormField
            name="state"
            control={control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>State</FormLabel>
                <Select onValueChange={field.onChange} value={field.value ?? ""}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a state" />
                    </SelectTrigger>
                  </FormControl>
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
        ) : (
          <TextField name="state" label="State or region" />
        )}
        <TextField name="country" label="Country" />
        <TextField name="postalCode" label="Postal code" placeholder="100001" />
      </div>
    </div>
  );
}
