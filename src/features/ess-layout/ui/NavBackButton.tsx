"use client";

import { ReactNode } from "react";

import { cn } from "@/lib/utils";
import BackButton from "@/shared/ui/back-button";

type NavBackButtonProps = {
  href: string;
  children: ReactNode;
  className?: string;
};

export default function NavBackButton({
  href,
  children,
  className,
}: NavBackButtonProps) {
  return (
    <BackButton href={href} label={children} className={cn("mb-0", className)} />
  );
}
