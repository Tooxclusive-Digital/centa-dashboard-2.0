import { useEffect, useEffectEvent, useRef, useState } from "react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import { nigerianBanks } from "../config/banks.data";

type Check = { state: "idle" | "checking" | "found" | "unknown"; for: string };

/**
 * Asks the bank whose account it is, once there's a bank and a full number.
 *
 * A name belongs to the account it was given for: changing the bank or the
 * number clears it (`onName("")`), so it can't be saved against another account.
 */
export function useAccountCheck({
  bankName,
  accountNumber,
  onName,
}: {
  bankName: string | undefined;
  accountNumber: string | undefined;
  onName: (name: string) => void;
}): Check["state"] {
  const axios = useAxiosAuth();
  const [check, setCheck] = useState<Check>({ state: "idle", for: "" });
  const named = useEffectEvent(onName);
  /** The last account the bank answered for. */
  const answered = useRef("");

  const number = accountNumber?.trim() ?? "";
  const code = nigerianBanks.find((bank) => bank.name === bankName)?.code;
  const key = code && /^\d{10}$/.test(number) ? `${number}/${code}` : "";

  useEffect(() => {
    if (answered.current && answered.current !== key) {
      answered.current = "";
      named("");
    }
    if (!key) return;
    let current = true;
    const wait = setTimeout(async () => {
      setCheck({ state: "checking", for: key });
      let name: string | undefined;
      try {
        const res = await axios.get(`/api/employee-finance/verify-account/${key}`);
        name = res.data?.data?.account_name;
      } catch {
        // Said as "unknown": they can check the number or type the name.
      }
      if (!current) return;
      answered.current = key;
      if (name) named(name);
      setCheck({ state: name ? "found" : "unknown", for: key });
    }, 600);
    return () => {
      current = false;
      clearTimeout(wait);
    };
  }, [axios, key]);

  return key && check.for === key ? check.state : "idle";
}
