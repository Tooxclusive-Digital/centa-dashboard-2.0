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
import Image from "next/image";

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
const AddMultipleEmployeesModal = ({ isOpen, onClose }: EmployeeModalProps) => {
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const uploadMultipleEmployees = useCreateMutation({
    endpoint: "/api/employees/bulk",
    successMessage: "Employees added successfully",
    refetchKey: "employees onboarding",
  });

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
    const formdata = new FormData();
    formdata.append("file", values.file[0]);
    await uploadMultipleEmployees(formdata, setError, form.reset, onClose);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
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
              href="https://res.cloudinary.com/dw1ltt9iz/raw/upload/v1757585673/employees_o8sif0.xlsx"
              download
            >
              <Button variant="outline" className="w-full">
                <Download className="w-4 h-4 mr-2" /> Download Example
              </Button>
            </Link>
          </div>

          <p className="text-sm text-ink-3 mt-2 w-2/3">
            Please Make sure the CSV file is formatted correctly. You can download
            an example above.
          </p>

          {/* Display error message if there is one */}
          {error ? <FormError message={error} /> : ""}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting}>
            Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddMultipleEmployeesModal;
