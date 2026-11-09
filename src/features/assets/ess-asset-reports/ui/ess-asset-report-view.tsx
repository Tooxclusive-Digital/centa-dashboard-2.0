"use client";

import Link from "next/link";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/shared/ui/select";
import { Button } from "@/shared/ui/button";
import { FormActions } from "@/shared/ui/form-actions";
import { Textarea } from "@/shared/ui/textarea";
import { FileUploadField } from "@/features/ess-layout/ui/FileUploadField";
import Loading from "@/shared/ui/loading";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";
import NavBackButton from "@/features/ess-layout/ui/NavBackButton";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";

import { reportTypes } from "../config/asset-report.options";
import {
  assetReportSchema,
  type AssetReportSchema,
} from "../schema/asset-report.schema";
import { useCreateAssetReport } from "../hooks/use-create-asset-report";

export function EssAssetReportView() {
  const params = useSearchParams();
  const assetId = params.get("assetId") || "";
  const assetName = params.get("assetName") || "Unknown Asset";

  const { data: session } = useSession();
  const { createAssetReport } = useCreateAssetReport();

  const form = useForm<AssetReportSchema>({
    resolver: zodResolver(assetReportSchema),
    defaultValues: {
      reportType: "Lost",
      description: "",
      document: null,
    },
  });

  if (!session) return <Loading />;

  const onSubmit = async (values: AssetReportSchema) => {
    await createAssetReport(
      {
        employeeId: session.employeeId ?? session.user.id,
        assetId,
        ...values,
        documentUrl: values.document ?? "",
      },
      () => null,
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <NavBackButton href="/ess/assets">Back to assets</NavBackButton>

      <PageHeader
        title="Report an issue"
        description="Report issues with your assets such as loss, damage, or replacement needs."
      />

      <SectionCard className="max-w-[640px]">
        <h2 className="mb-4 text-base font-semibold text-ink">{assetName}</h2>

        <div>
          <Form {...form}>
            <form id="asset-report-form"
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6"
              encType="multipart/form-data"
            >
              {/* Report type */}
              <FormField
                control={form.control}
                name="reportType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Report type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {reportTypes.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Description */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={4}
                        placeholder="Describe the issue"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Evidence upload */}
              <FormField
                control={form.control}
                name="document"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Photo or scan (optional)</FormLabel>
                    <FormControl>
                      <FileUploadField
                        value={field.value ?? null}
                        onChange={(base64) => field.onChange(base64)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

            </form>
          </Form>
        </div>
      </SectionCard>

      <FormActions>
        <Button type="submit" form="asset-report-form" isLoading={form.formState.isSubmitting}>
          Submit report
        </Button>
        <Button variant="outline" asChild>
          <Link href="/ess/assets">Cancel</Link>
        </Button>
      </FormActions>
    </div>
  );
}
