import Link from "next/link";

import { Button } from "@/shared/ui/button";
import { PencilIcon, PlusIcon } from "@/shared/ui/icons";

/** The small add or edit button on an employee record card. */
export function RecordLink({ href, label, add = false }: { href: string; label: string; add?: boolean }) {
  const Icon = add ? PlusIcon : PencilIcon;
  return (
    <Button variant="ghost" size="icon" asChild>
      <Link href={href} aria-label={label}>
        <Icon />
      </Link>
    </Button>
  );
}
