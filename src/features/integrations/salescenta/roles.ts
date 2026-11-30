import type { SalesCentaRole } from "./api";

/**
 * The plain choices most shop staff fit, each landing on a standard
 * SalesCenta role. The hints follow what those roles can do in SalesCenta
 * (workspace/docs/unification/salescenta-roles.md). SalesCenta has no
 * view-only role, so there's no "just look" choice. A company that renamed
 * one still gets the plain words; one it removed isn't offered.
 */
export const PLAIN_CHOICES = [
  { role: "sales", label: "Sell", hint: "The till, orders and their own deals" },
  { role: "sales_lead", label: "Lead sales", hint: "Sell, plus every deal and analytics" },
  { role: "manager", label: "Run the store", hint: "Day-to-day running, including the team" },
  { role: "staff", label: "Help in the shop", hint: "Orders, customers and stock; no payments" },
] as const;

/** A role's name as SalesCenta shows it, starting with a capital ("support" → "Support"). */
export function roleTitle(role: Pick<SalesCentaRole, "name" | "displayName">) {
  const text = role.displayName ?? role.name;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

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
  return role ? roleTitle(role) : name;
}
