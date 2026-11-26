"use client";

import { useRef, useState } from "react";
import { format } from "date-fns";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Trash, UploadCloud } from "lucide-react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { extractErrorMessage } from "@/shared/utils/errorHandler";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import FormError from "@/shared/ui/form-error";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

type EmployeeDocument = {
  id: string;
  type: string;
  fileName: string;
  status: string | null;
  uploadedAt: string | null;
};

const TYPES = [
  { value: "contract", label: "Contract" },
  { value: "offer_letter", label: "Offer letter" },
  { value: "id", label: "ID" },
  { value: "certificate", label: "Certificate" },
  { value: "other", label: "Other" },
];

/** Onboarding saves IDs as id_upload or image_upload. */
const typeLabel = (type: string) =>
  TYPES.find((t) => t.value === type)?.label ??
  (type === "id_upload" || type === "image_upload" ? "ID" : "Other");

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ".pdf,.docx,.png,.jpg,.jpeg";

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function EmployeeDocuments({ employeeId }: { employeeId: string }) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const queryKey = ["employee-documents", employeeId];

  const documents = useQuery<EmployeeDocument[]>({
    queryKey,
    queryFn: async () => (await axios.get(`/api/employees/${employeeId}/documents`)).data.data ?? [],
  });

  const [uploading, setUploading] = useState(false);

  const open = async (doc: EmployeeDocument) => {
    try {
      const res = await axios.get(`/api/employees/${employeeId}/documents/${doc.id}/link`);
      const url = res.data?.data?.url;
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast({ title: "That document didn’t open", description: extractErrorMessage(error), variant: "destructive" });
    }
  };

  const remove = async (doc: EmployeeDocument) => {
    await axios.delete(`/api/employees/${employeeId}/documents/${doc.id}`);
    await queryClient.invalidateQueries({ queryKey });
    toast({ title: "Document deleted", variant: "success" });
  };

  return (
    <DashboardCard
      title="Documents"
      description="Contracts, IDs and other files on their record. Only people who can see this profile can open them."
      action={
        <Button size="sm" onClick={() => setUploading(true)}>
          <UploadCloud size={16} />
          Upload document
        </Button>
      }
    >
      {documents.isPending ? (
        <Skeleton className="h-[120px] rounded-xl" />
      ) : documents.isError ? (
        <LoadError message="The documents didn’t load." onRetry={() => documents.refetch()} />
      ) : !documents.data?.length ? (
        <EmptyNote>No documents yet. Upload a contract, ID or certificate.</EmptyNote>
      ) : (
        <ul className="flex flex-col divide-y divide-line-faint">
          {documents.data.map((doc) => (
            <li key={doc.id} className="flex items-center gap-3 py-3">
              <FileText aria-hidden className="size-5 shrink-0 text-ink-3" />
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => open(doc)}
                  className="block max-w-full truncate text-left text-sm font-semibold text-ink hover:underline"
                >
                  {doc.fileName}
                </button>
                <p className="text-[13px] text-ink-3">
                  {typeLabel(doc.type)}
                  {doc.uploadedAt ? `, uploaded ${format(new Date(doc.uploadedAt), "d MMM yyyy")}` : ""}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => open(doc)}>
                View
              </Button>
              <ConfirmDialog
                title="Delete this document?"
                description={`“${doc.fileName}” is removed from their record. This can’t be undone.`}
                confirmLabel="Delete"
                onConfirm={() => remove(doc)}
                trigger={
                  <Button size="sm" variant="ghost" aria-label={`Delete ${doc.fileName}`}>
                    <Trash size={16} />
                  </Button>
                }
              />
            </li>
          ))}
        </ul>
      )}

      <UploadDocumentDialog
        open={uploading}
        onClose={() => setUploading(false)}
        onUploaded={async () => {
          setUploading(false);
          await queryClient.invalidateQueries({ queryKey });
          toast({ title: "Document uploaded", variant: "success" });
        }}
        employeeId={employeeId}
      />
    </DashboardCard>
  );
}

function UploadDocumentDialog({
  open,
  onClose,
  onUploaded,
  employeeId,
}: {
  open: boolean;
  onClose: () => void;
  onUploaded: () => void | Promise<void>;
  employeeId: string;
}) {
  const axios = useAxiosAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState("contract");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setFile(null);
    setError(null);
    setType("contract");
    if (inputRef.current) inputRef.current.value = "";
  };

  const choose = (next: File | null) => {
    setError(null);
    if (next && next.size > MAX_BYTES) {
      setFile(null);
      setError("Files can be up to 5 MB.");
      return;
    }
    setFile(next);
  };

  const upload = async () => {
    if (!file) {
      setError("Choose a file to upload.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await axios.post(`/api/employees/${employeeId}/documents`, {
        fileName: file.name,
        type,
        file: await readAsDataUrl(file),
      });
      reset();
      await onUploaded();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload document</DialogTitle>
          <DialogDescription>PDF, Word, PNG or JPG, up to 5 MB.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="document-type">Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="document-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="document-file">File</Label>
            <input
              ref={inputRef}
              id="document-file"
              type="file"
              accept={ACCEPT}
              onChange={(e) => choose(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-ink-2 file:mr-3 file:rounded-lg file:border-0 file:bg-fill file:px-3 file:py-2 file:text-sm file:font-semibold file:text-ink"
            />
          </div>
          {error ? <FormError message={error} /> : null}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              reset();
              onClose();
            }}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button onClick={upload} isLoading={saving}>
            Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
