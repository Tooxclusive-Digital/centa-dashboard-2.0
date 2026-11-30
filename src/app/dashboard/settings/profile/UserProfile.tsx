"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import { ProfileSchema } from "@/schema/user.schema";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormActions } from "@/shared/ui/form-actions";
import FormError from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import { MyConnections } from "@/features/integrations/ui/my-connections";
import PageHeader from "@/shared/ui/page-header";
import type { User } from "@/types/user.type";

import { ImageDropzone } from "../_components/image-dropzone";

type Values = z.infer<typeof ProfileSchema>;
type SavedUser = { avatar?: string; first_name?: string; last_name?: string };
const FORM_ID = "profile-form";

export default function UserProfile({ user }: { user: User }) {
  const [error, setError] = useState<string | null>(null);
  const { update: updateSession } = useSession();

  const form = useForm<Values>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      avatar: user.avatar || "",
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      email: user.email || "",
    },
    mode: "onChange",
  });

  const updateProfile = useUpdateMutation({
    endpoint: "/api/auth/profile",
    successMessage: "Profile saved",
    refetchKey: "user",
  });

  const onSubmit = async (values: Values) => {
    const saved = (await updateProfile(values, setError)) as
      | { data?: SavedUser }
      | SavedUser
      | undefined;
    if (!saved) return;
    const row: SavedUser = ("data" in saved && saved.data ? saved.data : saved) as SavedUser;

    // The top bar reads name and picture from the session, so refresh it.
    await updateSession({
      user: { avatar: row.avatar, firstName: row.first_name, lastName: row.last_name },
    });
    // Swap the picked image for its saved link, so saving again doesn't re-upload it.
    form.reset({ ...values, avatar: row.avatar ?? values.avatar });
  };

  return (
    <>
      <PageHeader title="Your profile" />

      <Form {...form}>
        <form
          id={FORM_ID}
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex max-w-[840px] flex-col gap-4 sm:gap-5"
        >
          {error ? <FormError message={error} /> : null}

          <DashboardCard title="Profile picture">
            <ImageDropzone
              round
              value={form.watch("avatar")}
              alt="Profile picture"
              onChange={(value) => form.setValue("avatar", value, { shouldDirty: true })}
            />
          </DashboardCard>

          <DashboardCard title="Details">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="first_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="last_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} disabled />
                    </FormControl>
                    <FormDescription>You sign in with this, so it can’t be changed.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>
        </form>
      </Form>

      {/* Saved as they change, so outside the form above. */}
      <MyConnections className="mt-4 flex max-w-[840px] flex-col gap-4 sm:mt-5 sm:gap-5" />

      <FormActions>
        <Button type="submit" form={FORM_ID} isLoading={form.formState.isSubmitting}>
          Save changes
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/settings">Cancel</Link>
        </Button>
      </FormActions>
    </>
  );
}
