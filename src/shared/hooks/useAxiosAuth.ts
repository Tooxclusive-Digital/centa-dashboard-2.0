"use client";

import { useSession } from "next-auth/react";

import { axiosInstance } from "@/lib/axios";
import { installAuthInterceptors, syncSessionTokens } from "@/shared/auth/session-tokens";

installAuthInterceptors(axiosInstance);

const useAxiosAuth = () => {
  const { data: session } = useSession();
  syncSessionTokens(session?.backendTokens);
  return axiosInstance;
};

export default useAxiosAuth;
