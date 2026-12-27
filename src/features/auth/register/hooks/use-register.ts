"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { toast } from "sonner";
import { isAxiosError } from "@/lib/axios";
import { getErrorMessage } from "@/shared/utils/getErrorMessage";

import { signupArrival } from "../lib/arrival";
import { RegisterSchema } from "../schema/register";

export type RegisterValues = z.infer<typeof RegisterSchema>;

export function useRegister() {
  const axiosInstance = useAxiosAuth();
  const router = useRouter();

  const [stage, setStage] = useState<0 | 1>(0);
  const [error, setError] = useState<string | null>(null); // API/server error
  const [stageError, setStageError] = useState<string | null>(null); // local stage check error

  const form = useForm<RegisterValues>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      passwordConfirmation: "",
      companyName: "",
      country: undefined as unknown as RegisterValues["country"],
      role: undefined as unknown as RegisterValues["role"],
      terms: true,
    },
    mode: "onSubmit",
  });

  useEffect(() => {
    signupArrival();
  }, []);

  const basicStageOneCheck = useCallback(
    (values: RegisterValues): string | null => {
      const { firstName, lastName, email, password, passwordConfirmation } =
        values;

      if (
        !firstName?.trim() ||
        !lastName?.trim() ||
        !email?.trim() ||
        !password ||
        !passwordConfirmation
      ) {
        return "Please fill in all required fields.";
      }

      const emailOk = /\S+@\S+\.\S+/.test(email);
      if (!emailOk) return "Please enter a valid email address.";

      if (password.length < 8) return "Password must be at least 8 characters.";
      if (password !== passwordConfirmation) return "Passwords do not match.";

      return null;
    },
    [],
  );

  const handleNext = useCallback(() => {
    setStageError(null);
    const values = form.getValues();

    const err = basicStageOneCheck(values);
    if (err) {
      setStageError(err);
      return;
    }
    setStage(1);
  }, [form, basicStageOneCheck]);

  // Step 1's fields aren't on screen in step 2, so their errors would be invisible.
  const STEP_ONE: (keyof RegisterValues)[] = [
    "firstName",
    "lastName",
    "email",
    "password",
    "passwordConfirmation",
  ];
  const handleInvalid = useCallback((errors: Partial<Record<keyof RegisterValues, unknown>>) => {
    if (STEP_ONE.some((name) => name in errors)) {
      setStageError("Check your details on this step.");
      setStage(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBack = useCallback(() => {
    setStageError(null);
    setStage(0);
  }, []);

  const onSubmit = useCallback(
    async (values: RegisterValues): Promise<void> => {
      setError(null);

      const domain = values.companyName
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-");

      try {
        const res = await axiosInstance.post(
          "/api/auth/register",
          { ...values, domain, arrival: signupArrival() },
          { withCredentials: true },
        );

        if (res.status === 201) {
          toast.success("Account Created");
          // Pass the address along so the verify screen can show where the code went.
          router.push(
            `/verify-email?email=${encodeURIComponent(values.email)}`,
          );
        }
      } catch (err) {
        if (isAxiosError(err) && err.response) {
          const msg =
            err.response.data?.error?.message ?? "Registration failed";
          setError(getErrorMessage(msg));
          return;
        }
        setError(getErrorMessage(err));
      }
    },
    [axiosInstance, router],
  );

  return useMemo(
    () => ({
      form,
      stage,
      error,
      stageError,
      handleNext,
      handleBack,
      handleInvalid,
      onSubmit,
    }),
    [form, stage, error, stageError, handleNext, handleBack, handleInvalid, onSubmit],
  );
}
