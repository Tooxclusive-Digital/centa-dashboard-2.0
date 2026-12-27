"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { useReport } from "@/features/reports/hooks/use-report";
import { isAxiosError } from "@/lib/axios";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import { useSavePayrollSetting } from "../use-payroll-settings";
import { RemitReusableModal } from "./_components/RemitResuableModal";

type DeductionKey = "apply_paye" | "apply_pension" | "apply_nhf" | "apply_nhis" | "apply_nsitf";
type TaxConfig = {
  applyPaye: boolean;
  applyPension: boolean;
  applyNhf: boolean;
  applyNhis: boolean;
  applyNsitf: boolean;
};
type FieldDef = { name: string; label: string; placeholder?: string };

const DEDUCTIONS: { key: DeductionKey; label: string; hint: string }[] = [
  { key: "apply_paye", label: "PAYE", hint: "Personal income tax" },
  { key: "apply_pension", label: "Pension", hint: "Employee and employer contributions" },
  { key: "apply_nhf", label: "NHF", hint: "National Housing Fund" },
  { key: "apply_nhis", label: "NHIS", hint: "National Health Insurance Scheme" },
  { key: "apply_nsitf", label: "NSITF", hint: "Nigeria Social Insurance Trust Fund" },
];

const TIN_FIELD: FieldDef = { name: "tin", label: "Company TIN", placeholder: "1234567890" };

/** Turning these on asks for the company's registration numbers first. */
const REQUIRED_FIELDS: Partial<Record<DeductionKey, FieldDef[]>> = {
  apply_paye: [
    TIN_FIELD,
    { name: "vatNumber", label: "VAT number", placeholder: "1234567890" },
  ],
  apply_pension: [{ name: "pensionCode", label: "Pension number" }],
  apply_nhf: [{ name: "nhfCode", label: "NHF number" }],
};

const ALL_OFF: Record<DeductionKey, boolean> = {
  apply_paye: false,
  apply_pension: false,
  apply_nhf: false,
  apply_nhis: false,
  apply_nsitf: false,
};

export const RemittanceSettings = ({
  size = "max-w-[840px]",
}: {
  size?: string;
}) => {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const save = useSavePayrollSetting();

  const [deductions, setDeductions] = useState(ALL_OFF);
  const [prompting, setPrompting] = useState<DeductionKey | null>(null);

  const config = useReport<TaxConfig>(["tax-configs"], "/api/payroll-settings/statutory-deductions");

  useEffect(() => {
    if (!config.data) return;
    setDeductions({
      apply_paye: Boolean(config.data.applyPaye),
      apply_pension: Boolean(config.data.applyPension),
      apply_nhf: Boolean(config.data.applyNhf),
      apply_nhis: Boolean(config.data.applyNhis),
      apply_nsitf: Boolean(config.data.applyNsitf),
    });
  }, [config.data]);

  // A company with no tax details yet gets a 404, which isn't a failure.
  const details = useQuery<{ companyId?: string } | null>({
    queryKey: ["tax-details"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      try {
        const res = await axios.get("/api/company-tax");
        return res.data.data ?? null;
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) return null;
        throw error;
      }
    },
  });

  const markTaxDetailsDone = async () => {
    await axios.post("/api/company-settings/onboarding-progress", {
      module: "payroll",
      task: "tax_details",
      status: "done",
    });
  };

  const createTaxDetails = useCreateMutation({
    endpoint: "/api/company-tax",
    successMessage: "Tax details saved",
    refetchKey: "tax-details onboarding payroll",
    onSuccess: markTaxDetailsDone,
  });

  const updateTaxDetails = useUpdateMutation({
    endpoint: "/api/company-tax",
    successMessage: "Tax details saved",
    refetchKey: "tax-details onboarding payroll",
    onSuccess: markTaxDetailsDone,
  });

  const toggle = async (key: DeductionKey) => {
    const next = !deductions[key];
    setDeductions((current) => ({ ...current, [key]: next }));
    const saved = await save(key, next, () =>
      setDeductions((current) => ({ ...current, [key]: !next })),
    );
    if (!saved) return;
    for (const queryKey of ["tax-configs", "onboarding", "payroll"]) {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    }
  };

  const handleSwitch = (key: DeductionKey) => {
    if (!deductions[key] && REQUIRED_FIELDS[key]) setPrompting(key);
    else toggle(key);
  };

  const handleDetails = async (values: Record<string, string>) => {
    if (!prompting) return false;
    const saved = details.data?.companyId
      ? await updateTaxDetails({ ...values })
      : await createTaxDetails(values);
    if (!saved) return false;
    await toggle(prompting);
    setPrompting(null);
    return true;
  };

  if (config.isPending || details.isPending) {
    return <Skeleton className={`h-[320px] rounded-2xl ${size}`} />;
  }
  if (!config.data || details.isError) {
    return (
      <LoadError
        message="Statutory deductions didn’t load."
        onRetry={() => {
          config.refetch();
          details.refetch();
        }}
      />
    );
  }

  // Every filing carries the TIN, so whichever is switched on first asks for it.
  const fieldsFor = (key: DeductionKey) => {
    const fields = REQUIRED_FIELDS[key] ?? [];
    return details.data?.companyId || fields.includes(TIN_FIELD) ? fields : [TIN_FIELD, ...fields];
  };

  const promptLabel = DEDUCTIONS.find((item) => item.key === prompting)?.label;

  return (
    <DashboardCard
      title="Statutory deductions"
      description="Choose what’s deducted from pay in each pay run."
      className={size}
    >
      <div>
        {DEDUCTIONS.map((item) => (
          <SettingRow key={item.key} label={item.label} hint={item.hint} htmlFor={item.key}>
            <Switch
              id={item.key}
              checked={deductions[item.key]}
              onCheckedChange={() => handleSwitch(item.key)}
            />
          </SettingRow>
        ))}
      </div>

      {prompting ? (
        <RemitReusableModal
          key={prompting}
          isOpen
          onClose={() => setPrompting(null)}
          onSubmit={handleDetails}
          fields={fieldsFor(prompting)}
          title={`${promptLabel} details`}
          confirmText="Save"
        />
      ) : null}
    </DashboardCard>
  );
};
