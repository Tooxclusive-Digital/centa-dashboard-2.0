"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { DateInput } from "@/shared/ui/date-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import type { ComingUp } from "../types";

type Choice = "confirm" | "extend" | "end";

/** The manager's call on how probation ends. HR decides from their inbox. */
export function RecommendProbationDialog({ item, onClose }: { item: ComingUp | null; onClose: () => void }) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [choice, setChoice] = useState<Choice>("confirm");
  const [newEndDate, setNewEndDate] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    setChoice("confirm");
    setNewEndDate("");
    setNote("");
  }, [item]);

  const send = useMutation({
    mutationFn: () =>
      axios.post(`/api/probation/${item?.employeeId}/recommendation`, {
        recommendation: choice,
        newEndDate: choice === "extend" ? newEndDate : undefined,
        note: note.trim() || undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["team"] });
      toast({ title: "Sent to HR", variant: "success" });
      onClose();
    },
    onError: (error) => toast({ title: extractErrorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item?.name}’s probation</DialogTitle>
          <DialogDescription>Your recommendation goes to HR, who make the decision.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Recommendation</Label>
            <Select value={choice} onValueChange={(value) => setChoice(value as Choice)}>
              <SelectTrigger aria-label="Recommendation">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="confirm">Confirm them</SelectItem>
                <SelectItem value="extend">Extend probation</SelectItem>
                <SelectItem value="end">End employment</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {choice === "extend" ? (
            <div className="flex flex-col gap-2">
              <Label>New end date</Label>
              <DateInput value={newEndDate} onChange={setNewEndDate} />
            </div>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="probation-note">Why (optional)</Label>
            <Textarea id="probation-note" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={send.isPending}>
            Cancel
          </Button>
          <Button onClick={() => send.mutate()} disabled={send.isPending || (choice === "extend" && !newEndDate)}>
            Send to HR
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
