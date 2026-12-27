export interface Taxes {
  id: string;
  tax_type: string;
  total_deductions: string;
  status: "pending" | "completed";
  month: string;
  /** The day the run was marked as paid; not on voluntary deductions. */
  paid_on?: string | null;
}
