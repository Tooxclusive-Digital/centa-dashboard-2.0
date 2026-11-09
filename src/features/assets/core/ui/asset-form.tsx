"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/shared/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { FormPage } from "@/shared/ui/form-page";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { AssetForm, assetSchema } from "@/schema/asset.schema";
import { isAxiosError } from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { DateInput } from "@/shared/ui/date-input";
import { EmployeeSingleSelect } from "@/shared/ui/employee-single-select";

const LIST = "/dashboard/assets";

export function AssetFormPage({
  isEditing = false,
  initialData,
  id,
}: {
  isEditing?: boolean;
  initialData?: Partial<AssetForm>;
  id?: string;
}) {
  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();
  const router = useRouter();
  const [error, setError] = useState("");

  const form = useForm<AssetForm>({
    resolver: zodResolver(assetSchema),
    defaultValues: initialData || {
      name: "",
      modelName: "",
      color: "",
      specs: "",
      category: "",
      manufacturer: "",
      serialNumber: "",
      purchasePrice: "",
      purchaseDate: "",
      locationId: "",
      employeeId: "",
    },
  });

  const fetchOfficeLocations = async (token: string) => {
    try {
      const res = await axiosInstance.get("/api/locations", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) return [];
    }
  };

  const {
    data: locations,
  } = useQuery({
    queryKey: ["office-locations"],
    queryFn: () =>
      fetchOfficeLocations(session?.backendTokens?.accessToken as string),
    enabled: !!session?.backendTokens?.accessToken,
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  const create = useCreateMutation({
    endpoint: "/api/assets",
    successMessage: "Asset saved",
    refetchKey: "assets",
    onSuccess: () => router.push(LIST),
  });

  const update = useUpdateMutation({
    endpoint: `/api/assets/${id}`,
    successMessage: "Asset updated",
    refetchKey: "assets",
    onSuccess: () => router.push(LIST),
  });

  const onSubmit = async (data: AssetForm) => {
    const cleanedData = {
      ...data,
      employeeId: data.employeeId?.trim() || undefined,
    };

    if (isEditing && id) {
      await update(cleanedData, setError);
    } else {
      await create(cleanedData, setError);
    }
  };


  return (
    <FormPage
      backHref={LIST}
      backLabel="Back to assets"
      title={isEditing ? "Edit asset" : "New asset"}
      formId="asset-form"
      submitLabel={isEditing ? "Save changes" : "Add asset"}
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form
          id="asset-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4 sm:gap-5"
        >
          {/* === Specification Section === */}
          <DashboardCard title="Specifications">
            <div className="flex flex-col gap-5">
            <FormField
              name="name"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Asset name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. MacBook Pro 16”" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                name="modelName"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Model name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. M3 Pro 14”" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="color"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Colour</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Space Gray" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="specs"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Specs</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="e.g. 16GB RAM, 512GB SSD"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="category"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Category</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Laptop">Laptop</SelectItem>
                        <SelectItem value="Monitor">Monitor</SelectItem>
                        <SelectItem value="Phone">Phone</SelectItem>
                        <SelectItem value="Furniture">Furniture</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="manufacturer"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Manufacturer</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Apple" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="serialNumber"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Serial number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. MBP-2024-001" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            </div>
          </DashboardCard>

          <DashboardCard title="Value">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              name="purchasePrice"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Purchase price</FormLabel>
                  <FormControl>
                    <Input type="text" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="purchaseDate"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Purchase date</FormLabel>
                  <DateInput
                    value={field.value}
                    onChange={(date) => {
                      field.onChange(date);
                    }}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          </DashboardCard>

          <DashboardCard title="Assignment">
          <div className="flex flex-col gap-5">
          <EmployeeSingleSelect
            name="employeeId"
            label="Assign to"
            placeholder="Search employees"
          />

          <FormField
            name="locationId"
            control={form.control}
            defaultValue={form.getValues("locationId") || ""} // Ensure default value
            render={({ field }) => (
              <FormItem>
                <FormLabel>Office</FormLabel>
                <Select
                  onValueChange={(value) => field.onChange(value)}
                  value={field.value}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an office" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations?.map(
                      (
                        role: {
                          id: string;
                          name: string;
                        },
                        index: number,
                      ) => (
                        <SelectItem key={index} value={role.id}>
                          {role.name}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          </div>
          </DashboardCard>
        </form>
      </Form>
    </FormPage>
  );
}
