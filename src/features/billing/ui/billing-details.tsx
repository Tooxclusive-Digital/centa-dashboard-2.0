"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import FormError from "@/shared/ui/form-error";
import GenericSheet from "@/shared/ui/generic-sheet";
import { PencilIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import { useSaveDetails, type DetailsBody } from "../api";
import type { BillingOverview } from "../types";

/** Who gets the bills, and what's printed on the receipts. */
export function BillingDetails({ billing }: { billing: BillingOverview }) {
  const { billing: details, canManage } = billing;
  const rows: [string, string | null][] = [
    ["Company", details.companyName],
    ["Receipts go to", details.email],
    ["Contact", [details.contactName, details.phone].filter(Boolean).join(", ") || null],
    ["Tax ID", details.taxId],
    ["Address", details.address],
  ];
  return (
    <DashboardCard
      title="Billing details"
      description="These appear on your receipts."
      action={canManage ? <EditDetails billing={billing} /> : null}
    >
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[13px] text-ink-3">{label}</dt>
            <dd className={value ? "mt-0.5 break-words font-medium text-ink" : "mt-0.5 text-ink-3"}>
              {value ?? "Not added"}
            </dd>
          </div>
        ))}
      </dl>
      {details.email ? null : (
        <p className="rounded-xl bg-warning-soft px-4 py-3 text-[13.5px] text-warning-ink">
          With no billing email, bills and receipts go to your main contact or an admin.
        </p>
      )}
    </DashboardCard>
  );
}

const FIELDS: { key: Exclude<keyof DetailsBody, "billingAddress">; label: string; type?: string; max: number }[] = [
  { key: "billingEmail", label: "Send bills and receipts to", type: "email", max: 255 },
  { key: "billingContactName", label: "Contact name", max: 255 },
  { key: "billingPhone", label: "Phone", type: "tel", max: 20 },
  { key: "billingTaxId", label: "Tax ID", max: 50 },
];

function EditDetails({ billing }: { billing: BillingOverview }) {
  const [open, setOpen] = useState(false);
  return (
    <GenericSheet
      open={open}
      onOpenChange={setOpen}
      title="Billing details"
      description="These appear on your receipts."
      trigger={
        <Button variant="outline" size="sm">
          <PencilIcon />
          Edit
        </Button>
      }
    >
      <DetailsForm billing={billing} onSaved={() => setOpen(false)} />
    </GenericSheet>
  );
}

/** Drawn when the sheet opens, so it always starts from what's saved. */
function DetailsForm({ billing, onSaved }: { billing: BillingOverview; onSaved: () => void }) {
  const save = useSaveDetails();
  const { email, contactName, phone, address, taxId } = billing.billing;
  const [values, setValues] = useState<DetailsBody>({
    billingEmail: email ?? "",
    billingContactName: contactName ?? "",
    billingPhone: phone ?? "",
    billingAddress: address ?? "",
    billingTaxId: taxId ?? "",
  });
  const set = (key: keyof DetailsBody, value: string) => setValues((v) => ({ ...v, [key]: value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(values, {
      onSuccess: () => {
        toast.success("Billing details saved");
        onSaved();
      },
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 p-1">
      {FIELDS.map(({ key, label, type, max }) => (
        <div key={key}>
          <Label htmlFor={key}>{label}</Label>
          <Input
            id={key}
            type={type ?? "text"}
            maxLength={max}
            value={values[key]}
            onChange={(e) => set(key, e.target.value)}
          />
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <Label htmlFor="billingAddress">Address</Label>
        <Textarea
          id="billingAddress"
          rows={3}
          maxLength={500}
          value={values.billingAddress}
          onChange={(e) => set("billingAddress", e.target.value)}
        />
      </div>
      <FormError message={save.isError ? extractErrorMessage(save.error) : undefined} />
      <Button type="submit" isLoading={save.isPending} className="self-start">
        Save details
      </Button>
    </form>
  );
}
