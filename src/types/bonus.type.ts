export type Bonus = {
  id: string;
  first_name: string;
  last_name: string;
  employee_id: string;
  bonus_type: string;
  amount: number;
  /** The month of the pay run it's in; null until one takes it. */
  payroll_month: string | null;
};
