import type { SalesCentaRole } from "./api";

/**
 * The plain choices most shop staff fit, each landing on a standard
 * SalesCenta role. A company that renamed one still gets the plain words;
 * one it removed isn't offered.
 */
export const PLAIN_CHOICES = [
  { role: "sales", label: "Sell", hint: "The till and their own deals" },
  { role: "sales_lead", label: "Lead sales", hint: "Everyone’s deals" },
  { role: "manager", label: "Run the store", hint: "The whole store" },
  { role: "staff", label: "Just look", hint: "View only" },
] as const;

const OWNER = "owner";

/** The plain choices this company has, then its other roles ("Something else"). */
export function roleChoices(roles: SalesCentaRole[]) {
  const usable = roles.filter((r) => r.name !== OWNER);
  const plain = PLAIN_CHOICES.filter((c) =>
    usable.some((r) => r.name === c.role),
  );
  const others = usable.filter(
    (r) => !PLAIN_CHOICES.some((c) => c.role === r.name),
  );
  return { plain, others };
}

/** "Sell", or the company's own name for a role of its own. */
export function roleLabel(name: string | null, roles: SalesCentaRole[]) {
  if (!name) return null;
  const plain = PLAIN_CHOICES.find((c) => c.role === name);
  if (plain) return plain.label;
  const role = roles.find((r) => r.name === name);
  return role?.displayName ?? role?.name ?? name;
}
