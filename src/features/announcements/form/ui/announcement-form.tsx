"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";

import type { AnnouncementFormValues } from "@/schema/annoucement.schema";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DateInput } from "@/shared/ui/date-input";
import { FileUploader } from "@/shared/ui/file-uploader";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import FormError from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { AddCategoryModal } from "../../categories/ui/add-category-modal";
import type { CreateAnnouncementElements } from "../../types/create-elements.types";

type UploadImage = { name: string; type: string; base64: string } | null;

export const ANNOUNCEMENT_FORM_ID = "announcement-form";

/** Blank means everyone, so an audience can be cleared after it's been set. */
function AudienceSelect({
  value,
  onChange,
  everyone,
  options,
}: {
  value: string | null | undefined;
  onChange: (value: string | null) => void;
  everyone: string;
  options: { id: string; name: string }[];
}) {
  return (
    <Select value={value || "all"} onValueChange={(next) => onChange(next === "all" ? null : next)}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-60 overflow-y-auto">
        <SelectItem value="all">{everyone}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function AnnouncementForm({
  form,
  onSubmit,
  elements,
  image,
  setImage,
  existingImage,
  error,
  bodyAction,
  dateHint,
}: {
  form: UseFormReturn<AnnouncementFormValues>;
  onSubmit: (values: AnnouncementFormValues) => Promise<void>;
  elements: CreateAnnouncementElements;
  image: UploadImage;
  setImage: (image: UploadImage) => void;
  existingImage?: string | null;
  error?: string | null;
  /** Shown beside the Body label, for the writing assistant. */
  bodyAction?: ReactNode;
  dateHint?: string;
}) {
  return (
    <Form {...form}>
      <form
        id={ANNOUNCEMENT_FORM_ID}
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12"
      >
        <DashboardCard title="Post" className="xl:col-span-8">
          <div className="flex flex-col gap-5">
            <FormField
              name="title"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <Input {...field} value={field.value ?? ""} />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="body"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-3">
                    <FormLabel>Body</FormLabel>
                    {bodyAction}
                  </div>
                  <RichTextEditor value={field.value ?? ""} onChange={field.onChange} />
                  <FormMessage />
                </FormItem>
              )}
            />
            {error ? <FormError message={error} /> : null}
          </div>
        </DashboardCard>

        <DashboardCard title="Details" className="xl:col-span-4">
          <div className="flex flex-col gap-5">
            <FormField
              name="categoryId"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-3">
                    <FormLabel>Category</FormLabel>
                    <AddCategoryModal />
                  </div>
                  <Select value={field.value || ""} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {elements.categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="departmentId"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <AudienceSelect
                    value={field.value}
                    onChange={field.onChange}
                    everyone="All departments"
                    options={elements.departments}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="locationId"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <AudienceSelect
                    value={field.value}
                    onChange={field.onChange}
                    everyone="All locations"
                    options={elements.locations}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="publishedAt"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Post date</FormLabel>
                  <DateInput value={field.value ?? ""} onChange={field.onChange} />
                  {dateHint ? <p className="text-[13px] text-ink-3">{dateHint}</p> : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-ink">Featured image</p>
              {existingImage && !image ? (
                <Image
                  src={existingImage}
                  alt=""
                  width={640}
                  height={320}
                  unoptimized
                  className="max-h-40 w-full rounded-xl object-cover"
                />
              ) : null}
              <FileUploader
                value={image}
                onChange={setImage}
                label={existingImage ? "Replace image" : "Upload image"}
                accept={{ "image/*": [".jpg", ".jpeg", ".png"] }}
              />
            </div>
          </div>
        </DashboardCard>
      </form>
    </Form>
  );
}
