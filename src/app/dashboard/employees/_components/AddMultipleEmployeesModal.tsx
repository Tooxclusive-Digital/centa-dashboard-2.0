"use client";

import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import FormError from "@/shared/ui/form-error";
import { Card } from "@/shared/ui/card";
import { Download, Trash, UploadCloud } from "lucide-react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/shared/ui/button";
import Link from "next/link";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { toast } from "sonner";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { importExampleUrl } from "@/shared/config/templates";
import { useSalesCentaOptions } from "@/features/integrations/salescenta/api";
import { accessStepUrl } from "@/features/integrations/salescenta/ui/access-step";
interface EmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: boolean;
}

const csvSchema = z.object({
  file: z
    .any()
    .refine((files) => files.length > 0, { message: "A file is required." })
    .refine(
      (files) => {
        const fileName = files[0]?.name.toLowerCase();
        return fileName.endsWith(".csv") || fileName.endsWith(".xlsx");
      },
      { message: "Only CSV and XLSX files are allowed." },
    ),
});
type SkippedRow = { rowIndex: number; email?: string; employeeNumber?: string; error: string };

type ImportResult = {
  successCount?: number;
  failedRows?: SkippedRow[];
  /** The people just added, for "Who will use SalesCenta?". */
  createdEmployeeIds?: string[];
};

const AddMultipleEmployeesModal = ({ isOpen, onClose }: EmployeeModalProps) => {
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  // Rows the last upload skipped, so HR can fix and upload just those.
  const [skipped, setSkipped] = useState<SkippedRow[]>([]);
  const [added, setAdded] = useState(0);
  // With SalesCenta connected, the upload is followed by "Who will use SalesCenta?".
  const router = useRouter();
  const salescenta = useSalesCentaOptions(isOpen);
  const [createdIds, setCreatedIds] = useState<string[]>([]);
  const askSalesCenta = (ids: string[]) =>
    router.push(accessStepUrl({ employeeIds: ids, from: "upload", next: "/dashboard/employees" }));

  const uploadMultipleEmployees = useCreateMutation({
    endpoint: "/api/employees/bulk",
    // The result decides the message: some rows can be skipped.
    successMessage: "",
    refetchKey: "employees onboarding",
  });

  const close = () => {
    setSkipped([]);
    setAdded(0);
    setCreatedIds([]);
    setError(null);
    onClose();
  };

  const form = useForm<z.infer<typeof csvSchema>>({
    resolver: zodResolver(csvSchema),
  });

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        setFileName(acceptedFiles[0].name);
        form.setValue("file", acceptedFiles as unknown as FileList);
      }
    },
    [form],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,

    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
      "application/vnd.ms-excel": [".xls"],
    },
    multiple: false,
  });

  const onSubmit = async (values: z.infer<typeof csvSchema>) => {
    setError(null);
    setSkipped([]);
    const formdata = new FormData();
    formdata.append("file", values.file[0]);
    const response = (await uploadMultipleEmployees(formdata, setError)) as
      | { data?: ImportResult }
      | ImportResult
      | undefined;
    if (!response) return;

    const result: ImportResult =
      "data" in response && response.data ? response.data : (response as ImportResult);
    const count = result.successCount ?? 0;
    const failed = result.failedRows ?? [];
    const ids = salescenta.data?.connected ? (result.createdEmployeeIds ?? []) : [];

    form.reset();
    setFileName(null);
    if (failed.length) {
      setAdded(count);
      setSkipped(failed);
      setCreatedIds(ids);
      return;
    }
    toast.success(count === 1 ? "1 employee added" : `${count} employees added`, { description: "Each of them gets an email inviting them to sign in." });
    close();
    if (ids.length) askSalesCenta(ids);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Upload CSV File</DialogTitle>
        </DialogHeader>
          <Card className="max-w-2xl mx-auto p-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)}>
                <FormField
                  name="file"
                  control={form.control}
                  render={() => (
                    <FormItem>
                      <FormLabel>{!fileName && "Select CSV File"}</FormLabel>
                      <FormControl>
                        {fileName ? (
                          <div className="gap-2 border-2 border-dashed border-line rounded-lg p-10 flex flex-col items-center justify-center cursor-pointer bg-surface hover:bg-surface transition-all">
                            <Image
                              src="/templates/sheet.png"
                              alt="CSV Icon"
                              width={40}
                              height={40}
                              className="mr-2"
                            />
                            <p className="text-success-ink text-lg">{fileName}</p>
                            <Button
                              type="button"
                              variant="outline"
                              className="text-error"
                              onClick={() => {
                                setFileName(null);
                                form.setValue("file", null);
                              }}
                            >
                              <Trash size={16} /> Remove
                            </Button>
                          </div>
                        ) : (
                          <div
                            {...getRootProps()}
                            className="border-2 border-dashed border-line rounded-lg p-10 flex flex-col items-center justify-center cursor-pointer bg-surface hover:bg-surface transition-all"
                          >
                            <input {...getInputProps()} />
                            <UploadCloud size={50} className="text-ink-2 mb-2" />
                            {isDragActive ? (
                              <p className="text-ink-2">Drop the file here...</p>
                            ) : (
                              <p className="text-ink-2">
                                Drag & drop or click to select
                              </p>
                            )}
                          </div>
                        )}
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </Card>

          <div className="flex justify-between mt-4">
            <Link
              href={importExampleUrl("employees")}
              download
            >
              <Button variant="outline" className="w-full">
                <Download className="w-4 h-4 mr-2" /> Download Example
              </Button>
            </Link>
          </div>

          <p className="text-sm text-ink-3 mt-2 w-2/3">
            Please make sure the file is formatted correctly. You can download
            an example above.
          </p>

          {/* Display error message if there is one */}
          {error ? <FormError message={error} /> : ""}

          {skipped.length ? (
            <div role="status" className="mt-4 rounded-xl bg-warning-soft p-4 text-sm">
              <p className="font-semibold text-ink">
                {added ? `${added} added. ` : ""}
                {skipped.length === 1 ? "1 row was skipped." : `${skipped.length} rows were skipped.`}
              </p>
              <p className="mt-1 text-ink-2">
                Fix these rows in your file, then upload just them again. Row numbers count the
                heading row.
              </p>
              <ul className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
                {skipped.map((row) => (
                  <li key={row.rowIndex} className="text-ink-2">
                    <span className="font-medium text-ink">Row {row.rowIndex + 1}</span>
                    {row.email ? ` (${row.email})` : ""}: {row.error}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            {skipped.length ? "Close" : "Cancel"}
          </Button>
          {skipped.length && createdIds.length ? (
            <Button
              variant="outline"
              onClick={() => {
                const ids = createdIds;
                close();
                askSalesCenta(ids);
              }}
            >
              Who will use SalesCenta?
            </Button>
          ) : null}
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting}>
            Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddMultipleEmployeesModal;
