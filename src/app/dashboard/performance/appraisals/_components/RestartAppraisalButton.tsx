import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { useState } from "react";
import { IoRefreshCircle } from "react-icons/io5";
import { Button } from "@/shared/ui/button";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";

type Props = {
  appraisalId: string;
};

export function RestartAppraisalButton({ appraisalId }: Props) {
  const [open, setOpen] = useState(false);

  const restartAppraisal = useDeleteMutation({
    endpoint: `/api/appraisals/${appraisalId}/restart`,
    successMessage: "Appraisal restarted successfully",
    onSuccess: () => {
      setOpen(false);
    },
    refetchKey: "appraisal-entries participants",
  });

  const handleRestart = () => restartAppraisal();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title="Restart this appraisal?"
      description="All its ratings are deleted and it starts again. This can’t be undone."
      confirmLabel="Restart"
      onConfirm={handleRestart}
      trigger={
        <Button variant="destructive">
          <IoRefreshCircle className="mr-2" />
          Restart appraisal
        </Button>
      }
    />
  );
}
