"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

/** Opens a payslip's PDF. Each link is made on the click and soon runs out. */
export function PayslipPdfButton({
  payslipId,
  children = "PDF",
  ...button
}: {
  payslipId: string;
  children?: ReactNode;
} & Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">) {
  const axios = useAxiosAuth();
  const [opening, setOpening] = useState(false);

  const open = async () => {
    // Opened before the request, or browsers block it as a pop-up.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    setOpening(true);
    try {
      const res = await axios.get(`/api/payslip/employee-payslip/${payslipId}/pdf`);
      const url = res.data.data.url as string;
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      toast.error("That payslip didn’t open", { description: extractErrorMessage(error) });
    } finally {
      setOpening(false);
    }
  };

  return (
    <Button type="button" variant="outline" {...button} disabled={opening} onClick={open}>
      <Download className="size-4" />
      {children}
    </Button>
  );
}
