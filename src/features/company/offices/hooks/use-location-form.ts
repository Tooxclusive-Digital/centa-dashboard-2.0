"use client";

import { useRef, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import type { officeLocation } from "@/types/location.type";

import type { Address } from "../lib/address";
import { hasGoogleMaps } from "../lib/google-maps";
import { savedPin, type Pin } from "../lib/position";
import { locationSchema, type LocationFormData } from "../schema/location.schema";

/** Every list an office shows in: the offices, a person's Location, and the set-up steps. */
const REFRESH = "office-locations company-elements onboarding";

export function useLocationForm({ location, onDone }: { location?: officeLocation; onDone: () => void }) {
  const [error, setError] = useState("");
  const [pin, setPin] = useState<Pin | null>(() => (location ? savedPin(location) : null));
  const [pinError, setPinError] = useState("");
  const positionRef = useRef<HTMLDivElement>(null);
  const [google, setGoogle] = useState(hasGoogleMaps);

  const form = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    // Head Office starts with only a name and country, so the rest can be null.
    defaultValues: {
      name: location?.name ?? "",
      locationType: location?.locationType ?? "OFFICE",
      street: location?.street ?? "",
      city: location?.city ?? "",
      state: location?.state ?? "",
      country: location?.country ?? "",
      postalCode: location?.postalCode ?? "",
    },
  });

  const create = useCreateMutation({
    endpoint: "/api/locations",
    successMessage: "Office added",
    refetchKey: REFRESH,
    onSuccess: onDone,
    onError: setError,
  });

  const update = useUpdateMutation({
    endpoint: `/api/locations/${location?.id}`,
    successMessage: "Office updated",
    refetchKey: REFRESH,
    onSuccess: onDone,
    onError: setError,
  });

  const placePin = (next: Pin) => {
    setPin(next);
    setPinError("");
  };

  /** A place from the search: its pin and, unless they pasted a position, its address. */
  const pickPlace = (found: Pin, address?: Address) => {
    placePin(found);
    // It says all of these, so none is left over from the last one.
    if (!address) return;
    for (const [name, value] of Object.entries(address) as [keyof Address, string][]) {
      form.setValue(name, value, { shouldDirty: true, shouldValidate: true });
    }
  };

  const askForPin = () => setPinError("Put the pin on the office first. Without it, nobody can clock in there.");

  const save = async (data: LocationFormData) => {
    if (!pin) {
      askForPin();
      positionRef.current?.scrollIntoView({ block: "center" });
      return;
    }
    setError("");
    const payload = { ...data, latitude: pin.lat, longitude: pin.lng, googlePlaceId: pin.placeId };
    if (location) await update(payload, setError);
    else await create(payload, setError);
  };

  const submit = (event: FormEvent) =>
    form.handleSubmit(save, () => {
      if (!pin) askForPin();
    })(event);

  return {
    form,
    pin,
    pinError,
    positionRef,
    placePin,
    pickPlace,
    google,
    dropGoogle: () => setGoogle(false),
    error,
    submit,
  };
}
