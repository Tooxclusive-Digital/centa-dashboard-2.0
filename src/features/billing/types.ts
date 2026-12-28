/** What the billing endpoints answer with (backend src/modules/billing). */

export type BillingCycle = "monthly" | "quarterly" | "semiannual" | "annual";

export type ModuleKey =
  | "payroll"
  | "expenses"
  | "assets"
  | "performance"
  | "recruitment"
  | "benefits";

export type Plan = {
  key: string;
  name: string;
  rank: number;
  /** Null when the price is agreed with the company (Enterprise). */
  pricePerEmployeeNGN: number | null;
  minimumMonthlyNGN: number | null;
  modules: { key: ModuleKey; label: string }[];
};

export type BillLine = { label: string; note: string | null; amount: number; vat?: true };

export type BankAccount = { bankName: string; accountName: string; accountNumber: string };

export type NextPayment = {
  planName: string;
  billingCycle: BillingCycle;
  dueAt: string | null;
  lines: BillLine[];
  amountNGN: number;
  creditNGN: number;
  toPayNGN: number;
  covers: { from: string; to: string };
};

export type BillingOverview = {
  plan: Plan | null;
  planName: string | null;
  status: "trialing" | "active" | "past_due" | "cancelled" | null;
  billingCycle: BillingCycle | null;
  billingCycleLabel: string | null;
  activeEmployees: number;
  amountNGN: number | null;
  amountIsAgreed: boolean;
  /** Added to plan prices. 0 when there's none. */
  vatPercent: number;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  dueAt: string | null;
  daysUntilDue: number | null;
  readOnly: boolean;
  contactEmail: string;
  plans: Plan[];
  billing: {
    companyName: string;
    email: string | null;
    contactName: string | null;
    phone: string | null;
    address: string | null;
    taxId: string | null;
  };
  /** May change the details. */
  canManage: boolean;
  /** May pay and change the plan too: not in a CentaHR support session. */
  canPay: boolean;
  /** Paystack is switched on. */
  online: boolean;
  people: { active: number; probation: number; onLeave: number };
  creditNGN: number;
  /** Paid for in the trial: the free days run until then. */
  freeUntil: string | null;
  /** The plan the paid period is for, which may not have started. */
  paidPlan: Plan | null;
  nextPayment: NextPayment | null;
  change: { planName: string; billingCycleLabel: string; from: string } | null;
  card: {
    label: string;
    brand: string | null;
    last4: string | null;
    expMonth: string | null;
    expYear: string | null;
  } | null;
  autoPay: boolean;
  accountNumber: BankAccount | null;
  declined: {
    card: string | null;
    reason: string | null;
    triedAt: string[];
    /** The days we'll still try the card. */
    nextTries: string[];
  } | null;
  lastDay: string | null;
  openTransfer: {
    reference: string;
    kind: Payment["kind"];
    planName: string | null;
    billingCycle: BillingCycle | null;
    amountNGN: number;
    createdAt: string;
  } | null;
};

type OptionBase = {
  planKey: string;
  billingCycle: BillingCycle;
  /** The plan's price for a whole period, before VAT. */
  priceNGN: number | null;
  /** What that period comes to, with VAT. */
  nextNGN: number | null;
};

export type PlanOption = OptionBase &
  (
    | {
        action: "pay";
        lines: BillLine[];
        creditNGN: number;
        toPayNGN: number;
        paidTo: string;
        startsOn: string | null;
      }
    | { action: "later"; from: string }
    | { action: "current" }
    | { action: "ask"; why: string }
  );

export type PlanOptions = {
  people: number;
  billingCycle: BillingCycle;
  options: PlanOption[];
};

export type Usage = {
  people: number;
  leave: { requests: number; approved: number };
  payroll: { runs: number; lastRunOn: string | null };
  reimbursements: { all: number; waiting: number };
  salaryAdvances: { people: number; owedNGN: number };
  assets: number;
  performance: { goals: number; appraisals: number };
  jobs: number;
  benefits: number;
};

export type Payment = {
  id: string;
  reference: string;
  receiptNumber: string | null;
  /** A first payment, a renewal, a change of plan, or checking a new card. */
  kind: "start" | "renewal" | "change" | "card";
  status: "pending" | "paid" | "credited" | "failed" | "closed";
  method: "card" | "transfer";
  planName: string | null;
  billingCycle: BillingCycle | null;
  people: number | null;
  lines: BillLine[];
  amountNGN: number;
  creditNGN: number;
  periodStart: string | null;
  periodEnd: string | null;
  startsOn: string | null;
  paidWith: string | null;
  failureReason: string | null;
  receiptEmail: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type Transfer = Payment & {
  receivedNGN: number;
  toPayNGN: number;
  bank: (BankAccount & { isTheirOwn: boolean; narration: string | null }) | null;
};
