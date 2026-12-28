"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import type {
  BillingCycle,
  BillingOverview,
  Payment,
  PlanOptions,
  Transfer,
  Usage,
} from "./types";

export const BILLING_HOME = "/dashboard/settings/billing";
const ROOT = ["billing"] as const;

function useBillingQuery<T>(key: string, path: string, enabled = true) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<T>({
    queryKey: [...ROOT, key],
    queryFn: async () => (await axios.get(`/api/billing${path}`)).data.data as T,
    enabled: enabled && Boolean(session?.backendTokens?.accessToken),
  });
}

export const useBilling = () => useBillingQuery<BillingOverview>("summary", "");
export const usePlanOptions = () => useBillingQuery<PlanOptions>("options", "/options");
export const usePayments = () => useBillingQuery<Payment[]>("payments", "/payments");
/** Only for those who choose the plan: it counts records in every module. */
export const useUsage = (enabled: boolean) => useBillingQuery<Usage>("usage", "/usage", enabled);

const TRANSFER_CHECK_MS = 10_000;

/** Asks again every few seconds until the transfer lands. */
export function useTransfer(reference: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<Transfer>({
    queryKey: [...ROOT, "transfer", reference],
    queryFn: async () =>
      (await axios.get(`/api/billing/transfers/${encodeURIComponent(reference)}`)).data.data as Transfer,
    enabled: Boolean(session?.backendTokens?.accessToken),
    refetchInterval: ({ state }) =>
      !state.data || state.data.status === "pending" ? TRANSFER_CHECK_MS : false,
  });
}

const CONFIRM_EVERY_MS = 4000;
/** About a minute. After that the page says we'll email them instead. */
const CONFIRM_TIMES = 15;

/** Back from Paystack: asks whether it was paid, until there's an answer. */
export function useConfirmPayment(reference: string | null) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const query = useQuery<Payment>({
    queryKey: [...ROOT, "paid", reference],
    queryFn: async () =>
      (await axios.post(`/api/billing/payments/${encodeURIComponent(reference ?? "")}/confirm`)).data
        .data as Payment,
    enabled: Boolean(reference && session?.backendTokens?.accessToken),
    refetchOnWindowFocus: false,
    refetchInterval: ({ state }) =>
      state.data?.status === "pending" && state.dataUpdateCount < CONFIRM_TIMES ? CONFIRM_EVERY_MS : false,
  });
  return { ...query, stillWaiting: query.data?.status === "pending" };
}

export type CheckoutBody = {
  renew?: boolean;
  planKey?: string;
  billingCycle?: BillingCycle;
  method: "card" | "transfer";
  autoPay?: boolean;
  receiptEmail?: string;
  phone?: string;
};

export type CheckoutAnswer = { reference: string; status: "paid" | "pending"; payUrl: string | null };

/** Every change here moves something on the billing pages, so they all reload. */
function useBillingChange<Body, Answer>(
  send: (axios: ReturnType<typeof useAxiosAuth>, body: Body) => Promise<{ data: { data: Answer } }>,
  { quiet = false, leaving = false }: { quiet?: boolean; leaving?: boolean } = {},
) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: Body) => (await send(axios, body)).data.data,
    // Waits for the new numbers, unless they're off to another page.
    onSuccess: () => {
      const reloaded = queryClient.invalidateQueries({ queryKey: ROOT });
      return leaving ? undefined : reloaded;
    },
    // A form shows its own error, beside the button.
    onError: (error) => {
      if (!quiet) toast.error(extractErrorMessage(error));
    },
  });
}

export const useCheckout = () =>
  useBillingChange<CheckoutBody, CheckoutAnswer>((axios, body) => axios.post("/api/billing/checkout", body), {
    quiet: true,
    leaving: true,
  });

export const usePayNow = () =>
  useBillingChange<void, Payment>((axios) => axios.post("/api/billing/pay-now"));

export const useChangeCard = () =>
  useBillingChange<void, { reference: string; payUrl: string }>((axios) => axios.post("/api/billing/card"), {
    quiet: true,
    leaving: true,
  });

export const useAutoPay = () =>
  useBillingChange<boolean, { on: boolean }>((axios, on) => axios.patch("/api/billing/auto-pay", { on }));

export const useChangePlan = () =>
  useBillingChange<
    { planKey: string; billingCycle: BillingCycle; reason?: string },
    { planName: string; from: string }
  >((axios, body) => axios.post("/api/billing/change", body), { quiet: true });

export const useCancelChange = () =>
  useBillingChange<void, unknown>((axios) => axios.delete("/api/billing/change"), { quiet: true });

export type DetailsBody = {
  billingEmail: string;
  billingContactName: string;
  billingPhone: string;
  billingAddress: string;
  billingTaxId: string;
};

export const useSaveDetails = () =>
  useBillingChange<DetailsBody, unknown>((axios, body) => axios.patch("/api/billing/details", body), {
    quiet: true,
  });

export function useDownloadReceipt() {
  const axios = useAxiosAuth();
  return useMutation({
    mutationFn: async ({ id, receiptNumber }: Pick<Payment, "id" | "receiptNumber">) => {
      const response = await axios.get(`/api/billing/payments/${id}/receipt`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `CentaHR-receipt-${receiptNumber ?? id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
    onError: () => toast.error("The receipt didn’t download. Try again."),
  });
}
