"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/shared/ui/select";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useQuery } from "@tanstack/react-query";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";

const schema = z.object({
  cycleId: z.string().uuid({ message: "Cycle is required" }),
});

type SelfReviewInput = z.infer<typeof schema>;

type Props = {
  open: boolean;
  setOpen: (val: boolean) => void;
};

export default function ReviewEmployeeSelfCreateModal({
  open,
  setOpen,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const form = useForm<SelfReviewInput>({
    resolver: zodResolver(schema),
    defaultValues: { cycleId: undefined as any },
    mode: "onChange",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["selfReviewCycles"],
    queryFn: async () => {
      const cyclesRes = await axios.get("/api/performance-cycle");
      return { cycles: cyclesRes.data.data };
    },
    enabled: Boolean(session?.backendTokens?.accessToken) && open,
  });

  const mutation = useCreateMutation({
    endpoint: "/api/performance-assessments",
    refetchKey: "ess-appraisals reviews reviews-counts",
    successMessage: "Self assessment created",
    onSuccess: () => {
      setOpen(false);
      form.reset();
    },
  });

  const onSubmit = (values: SelfReviewInput) => {
    if (!session?.employeeId) return;
    // Only send cycle + type. Backend resolves employee + template.
    mutation({
      cycleId: values.cycleId,
      type: "self",
      revieweeId: session.employeeId,
    } as any);
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && setOpen(false)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>New self assessment</DialogTitle>
        </DialogHeader>
          <Form {...form}>
            <form className="space-y-5">
              <FormField
                name="cycleId"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Performance cycle</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange} disabled={isLoading}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={isLoading ? "Loading cycles…" : "Select a cycle"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {data?.cycles?.map(
                          (cycle: { id: string; name: string }) => (
                            <SelectItem key={cycle.id} value={cycle.id}>
                              {cycle.name}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting} disabled={!form.formState.isValid}>
            Create assessment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
