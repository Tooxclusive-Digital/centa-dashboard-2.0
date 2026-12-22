"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import { nigerianBanks } from "../../config/banks.data";
import { useAccountCheck } from "../../hooks/use-account-check";
import type { AddEmployeeValues } from "../schema";
import { TextField } from "./text-field";

/** Their bank, with the name on the account looked up once the number is in. */
export function BankFields() {
  const { control, setValue } = useFormContext<AddEmployeeValues>();
  const [bankName, accountNumber] = useWatch({ control, name: ["bankName", "bankAccountNumber"] });
  const state = useAccountCheck({
    bankName,
    accountNumber,
    onName: (name) => setValue("bankAccountName", name, { shouldDirty: true }),
  });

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
