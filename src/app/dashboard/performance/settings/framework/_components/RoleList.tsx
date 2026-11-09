// components/performance/RoleList.tsx
"use client";

import { Button } from "@/shared/ui/button";
import React from "react";

type Role = {
  id: string;
  title: string;
};

interface RoleListProps {
  roles: Role[];
  activeRoleId: string;
  onSelect: (roleId: string) => void;
}

export default function RoleList({
  roles,
  activeRoleId,
  onSelect,
}: RoleListProps) {
  return (
    <div className="">
      <h3 className="mb-4 font-display text-lg font-semibold tracking-[-0.01em] text-ink">Job Roles</h3>
      <ul className="space-y-2">
        {roles.map((role) => (
          <li key={role.id}>
            <Button
              onClick={() => onSelect(role.id)}
              className={`h-auto w-full justify-start rounded-xl border px-3 py-2.5 text-left font-medium shadow-none ${
                activeRoleId === role.id
                  ? "border-transparent bg-primary-soft font-semibold text-primary hover:bg-primary-soft"
                  : "border-line-soft bg-white text-ink hover:bg-[#F3F5F7]"
              }`}
            >
              {role.title}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
