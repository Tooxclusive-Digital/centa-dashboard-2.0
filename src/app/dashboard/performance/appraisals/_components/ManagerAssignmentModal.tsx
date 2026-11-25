"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useEffect } from "react";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import Loading from "@/shared/ui/loading";

const schema = z.object({
  managerId: z.string().min(1, "Manager is required"),
});

type ManagerFormInput = z.infer<typeof schema>;

interface Manager {
  id: string;
  name: string;
}

interface Props {
  open: boolean;
  setOpen: (val: boolean) => void;
  appraisalId: string;
  currentManagerId?: string | null;
}

export default function ManagerAssignmentModal({
  open,
  setOpen,
  appraisalId,
  currentManagerId,
}: Props) {
  const { data: session, status } = useSession();
  const axios = useAxiosAuth();
  const form = useForm<ManagerFormInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      managerId: currentManagerId || "",
    },
  });

  useEffect(() => {
    form.reset({
      managerId: currentManagerId || "",
    });
  }, [currentManagerId, form]);

  const {
    data: managers,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["all-managers"],
    queryFn: async () => {
      const res = await axios.get("/api/employees/company-managers/all");
      return res.data.data;
    },
    enabled: !!session?.backendTokens?.accessToken && open,
  });

  const update = useUpdateMutation({
    endpoint: `/api/appraisals/${appraisalId}/manager`,
    successMessage: "Manager updated",
    refetchKey: "appraisal-cycles", // or "appraisals", depending on where it's used
  });

  const onSubmit = async (data: ManagerFormInput) => {
    await update(data);
    setOpen(false);
    form.reset();
  };

  if (status === "loading" || isLoading) return <Loading />;
  if (isError)
    return <p className="p-4 text-danger">Error loading form data</p>;

  return (
    <Dialog open={open} onOpenChange={(open) => !open && setOpen(false)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Re-Assign Manager</DialogTitle>
        </DialogHeader>
          <Form {...form}>
            <FormField
              control={form.control}
              name="managerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Manager</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a manager" />
                    </SelectTrigger>
                    <SelectContent>
                      {managers.map((manager: Manager) => (
                        <SelectItem key={manager.id} value={manager.id}>
                          {manager.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </Form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting} disabled={!form.formState.isValid}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
