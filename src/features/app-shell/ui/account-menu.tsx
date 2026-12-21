"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  BuildingIcon,
  ChevronDownIcon,
  LogOutIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
  type IconComponent,
} from "@/shared/ui/icons";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import { ACCOUNT_LINKS, BILLING_LINK } from "../config/admin-nav";

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  hr_manager: "HR manager",
  manager: "Manager",
  payroll_specialist: "Payroll specialist",
  finance_officer: "Finance officer",
  recruiter: "Recruiter",
  employee: "Employee",
};

const LINK_ICONS: Record<string, IconComponent> = {
  Profile: UserIcon,
  "Company profile": BuildingIcon,
  "Roles & permissions": UsersIcon,
  "Billing and plan": WalletIcon,
};

export function roleLabel(role: unknown) {
  const first = Array.isArray(role) ? role[0] : role;
  if (typeof first !== "string") return "";
  return ROLE_LABELS[first] ?? first.replace(/_/g, " ");
}

export async function logOut() {
  window.localStorage.removeItem("workspace");
  window.localStorage.removeItem("last_mgr");
  window.localStorage.removeItem("last_emp");
  await signOut({ callbackUrl: "/login" });
}

const itemClass =
  "flex min-h-[42px] cursor-pointer items-center gap-3 rounded-[10px] px-2.5 text-sm font-medium text-ink outline-none focus:bg-tint data-[highlighted]:bg-tint";

export type AccountLink = { label: string; href: string };

export function AccountMenu({
  showAccountLinks,
  links,
}: {
  showAccountLinks: boolean;
  /** Used instead of the admin account links, e.g. in the employee portal. */
  links?: AccountLink[];
}) {
  const { data: session } = useSession();
  const user = session?.user;
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Your account";
  const role = roleLabel(user?.role);
  const canSeeBilling = ((session?.permissions ?? []) as string[]).includes("billing.read");
  const menuLinks: AccountLink[] = links ?? [
    ...(showAccountLinks ? ACCOUNT_LINKS : []),
    ...(canSeeBilling ? [BILLING_LINK] : []),
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${name}`}
        className={cn(
          "group flex h-11 cursor-pointer items-center gap-2.5 rounded-[14px] pl-1 pr-1 text-left transition-colors hover:bg-tint-strong md:pr-2",
          focusRing,
        )}
      >
        <PersonAvatar name={name} src={user?.avatar} />
        <span className="hidden flex-col md:flex">
          <span className="text-sm font-semibold text-ink">{name}</span>
          {role ? <span className="text-xs text-ink-3">{role}</span> : null}
        </span>
        <ChevronDownIcon
          className="hidden size-4 text-ink-3 transition-transform group-data-[state=open]:rotate-180 md:block"
          strokeWidth={2}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[280px] rounded-2xl border border-line-soft bg-white p-2 text-ink shadow-[0_16px_40px_rgba(20,33,43,0.12)]"
      >
        <DropdownMenuLabel className="flex items-center gap-3 px-2.5 pb-3.5 pt-2.5 font-normal">
          <PersonAvatar name={name} src={user?.avatar} size="lg" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[14.5px] font-semibold">{name}</span>
            {user?.email ? (
              <span className="truncate text-[13px] text-ink-3">{user.email}</span>
            ) : null}
          </span>
        </DropdownMenuLabel>

        {menuLinks.length > 0 ? (
          <>
            <DropdownMenuSeparator className="mx-1 mb-1.5 bg-fill" />
            {menuLinks.map(({ label, href }) => {
              const Icon = LINK_ICONS[label] ?? UserIcon;
              return (
                <DropdownMenuItem key={href} asChild className={itemClass}>
                  <Link href={href}>
                    <Icon className="size-[18px] text-ink-2" />
                    {label}
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </>
        ) : null}

        <DropdownMenuSeparator className="mx-1 my-1.5 bg-fill" />
        <DropdownMenuItem
          onSelect={() => void logOut()}
          className={cn(itemClass, "font-semibold text-danger")}
        >
          <LogOutIcon className="size-[18px]" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
