import { useState } from "react";
import { axiosInstance } from "@/lib/axios";
import { toast } from "sonner";

export function useDownloadFile(token?: string) {
  const [isLoading, setIsLoading] = useState(false);

  const download = async (endpoint: string) => {
    if (!token) return;

    setIsLoading(true);
    try {
      const res = await axiosInstance.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const fileUrl = res.data?.data?.url?.url ?? res.data?.data?.url ?? null;

      if (fileUrl) {
        window.open(fileUrl, "_blank");
      } else {
        toast.error("Download failed", { description: "No file URL found." });
      }
    } catch {
      toast.error("Error", { description: "Something went wrong." });
    } finally {
      setIsLoading(false);
    }
  };

  return { download, isLoading };
}
