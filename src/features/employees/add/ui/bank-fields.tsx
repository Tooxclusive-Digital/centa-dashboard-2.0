"use client";

import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import { nigerianBanks } from "../../config/banks.data";
import type { AddEmployeeValues } from "../schema";
import { TextField } from "./text-field";

type Check = { state: "idle" | "checking" | "found" | "unknown"; for: string };

/** Their bank, with the name on the account looked up once the number is in. */
export function BankFields() {
  const { control, setValue } = useFormContext<AddEmployeeValues>();
  const [bankName, number = ""] = useWatch({ control, name: ["bankName", "bankAccountNumber"] });
  const axios = useAxiosAuth();
  const [check, setCheck] = useState<Check>({ state: "idle", for: "" });

  const account = number.trim();
  const code = nigerianBanks.find((bank) => bank.name === bankName)?.code;
  const key = code && /^\d{10}$/.test(account) ? `${account}/${code}` : "";

  useEffect(() => {
    if (!key) return;
    let current = true;
    const wait = setTimeout(async () => {
      setCheck({ state: "checking", for: key });
      try {
        const res = await axios.get(`/api/employee-finance/verify-account/${key}`);
        if (!current) return;
        const name = res.data?.data?.account_name as string | undefined;
        if (name) setValue("bankAccountName", name, { shouldDirty: true });
        setCheck({ state: name ? "found" : "unknown", for: key });
      } catch {
        if (current) setCheck({ state: "unknown", for: key });
      }
    }, 600);
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [axios, key, setValue]);

  const state = key && check.for === key ? check.state : "idle";

  return (
    <>
      <FormField
        name="bankName"
        control={control}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Bank</FormLabel>
            <Select value={field.value ?? ""} onValueChange={field.onChange}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select a bank" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {nigerianBanks.map((bank) => (
                  <SelectItem key={bank.name} value={bank.name}>
                    {bank.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <TextField name="bankAccountNumber" label="Account number" inputMode="numeric" />
      <FormField
        name="bankAccountName"
        control={control}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Account name</FormLabel>
            <FormControl>
              <Input {...field} value={field.value ?? ""} />
            </FormControl>
            <p role="status" className="text-[13px] text-ink-3">
              {state === "checking"
                ? "Looking up the name on this account…"
                : state === "unknown"
                  ? "We couldn’t look this account up. Check the number, or type the name yourself."
                  : null}
            </p>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
