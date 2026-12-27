/** Roles that handle everyone's claims. Anyone else handles their own and their team's. */
const COMPANY_WIDE = ["super_admin", "admin", "hr_manager", "payroll_specialist"];

export const handlesEveryonesClaims = (role: unknown) => COMPANY_WIDE.includes(String(role));
