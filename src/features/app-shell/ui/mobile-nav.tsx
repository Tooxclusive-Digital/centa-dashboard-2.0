"use client";

import { useState } from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";
import { CENTA_LOGO_SRC } from "@/shared/constants/brand";
import { focusRing } from "@/shared/ui/focus-ring";
import { MenuIcon } from "@/shared/ui/icons";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";

import type { AdminNav } from "../model/use-admin-nav";
import { SidebarNav } from "./sidebar-nav";
import { WorkspaceSwitch } from "./workspace-switch";

/** Menu button + slide-in drawer with the same navigation and the My HR / Work switch (<1024px). */
export function MobileNav({ nav }: { nav: AdminNav }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className={cn(
            "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-ink transition-colors hover:bg-tint-strong lg:hidden",
            focusRing,
          )}
        >
          <MenuIcon className="size-[22px]" strokeWidth={2} />
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="no-scrollbar w-[300px] overflow-y-auto border-0 bg-nav px-3.5 py-5 text-white [&>button]:text-white"
      >
        <SheetTitle className="sr-only">Main menu</SheetTitle>
        <div className="mb-5 px-2.5">
          <Image
            src={CENTA_LOGO_SRC}
            alt="Centa"
            width={87}
            height={30}
            className="h-[30px] w-auto"
          />
        </div>
        {/* The top bar hides the switch below 768px; this is the way back to My HR there. */}
        <WorkspaceSwitch className="mx-2.5 mb-5 flex w-fit" />
        <SidebarNav nav={nav} variant="drawer" onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
