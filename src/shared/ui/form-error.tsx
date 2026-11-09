import React from "react";
import { cn } from "@/lib/utils";

interface FormErrorProps {
  message?: string;
  className?: string;
}

const FormError: React.FC<FormErrorProps> = ({ message, className }) => {
  if (!message) return null;

  return (
    <p className={cn("mt-1 text-[13px] font-semibold text-danger", className)}>
      {message}
    </p>
  );
};

export default FormError;
