"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

import { locationSchema, type LocationFormData } from "../schema/location.schema";

export type LocationRecord = LocationFormData & {
  id: string;
  latitude: number;
  longitude: number;
};

const LAGOS = { lat: 6.5244, lng: 3.3792 };
const isCoordinate = (value: unknown) => typeof value === "number" && !isNaN(value) && value !== 0;

export function useLocationForm({
  location,
  onDone,
}: {
  location?: LocationRecord;
  onDone: () => void;
}) {
  const [error, setError] = useState("");
  const [coords, setCoords] = useState(
    location && isCoordinate(location.latitude) && isCoordinate(location.longitude)
      ? { lat: location.latitude, lng: location.longitude }
      : LAGOS,
  );

  const form = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    defaultValues: location ?? {
      name: "",
      street: "",
      city: "",
      state: "",
      country: "",
      postalCode: "",
    },
  });

  const create = useCreateMutation({
    endpoint: "/api/locations",
    successMessage: "Office added",
    refetchKey: "office-locations onboarding",
    onSuccess: onDone,
    onError: setError,
  });

  const update = useUpdateMutation({
    endpoint: `/api/locations/${location?.id}`,
    successMessage: "Office updated",
    refetchKey: "office-locations onboarding",
    onSuccess: onDone,
    onError: setError,
  });

  const onSubmit = async (data: LocationFormData) => {
    const payload = { ...data, latitude: coords.lat, longitude: coords.lng };
    if (location) await update(payload, setError);
    else await create(payload, setError);
  };

  return { form, coords, setCoords, error, onSubmit };
}
