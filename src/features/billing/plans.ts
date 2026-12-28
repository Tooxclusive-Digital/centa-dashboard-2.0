import {
  BoxIcon,
  BriefcaseIcon,
  GiftIcon,
  ReceiptIcon,
  TargetIcon,
  WalletIcon,
  type IconComponent,
} from "@/shared/ui/icons";

import { BILLING_HOME } from "./api";
import { count, day, naira } from "./format";
import type { BillingCycle, BillingOverview, ModuleKey, Payment, Plan, PlanOption, PlanOptions, Usage } from "./types";

/** In every plan. */
export const CORE = [
  "Staff records and onboarding",
  "Attendance, leave and rotas",
  "Documents and ready-made courses",
  "Company feed, shoutouts and chat",
  "Phone app for everyone",
];

type Closing = { icon: IconComponent; name: string; text: string; needsLook?: boolean };

type ModuleCopy = {
  icon: IconComponent;
  name: string;
  /** As it reads in the middle of a sentence. */
  word: string;
  /** Its lines on a plan's card and in the comparison. */
  features: string[];
  /** What the company has done with it, or null if nothing. */
  used: (usage: Usage) => string | null;
  /** The same as a sentence, for a plan that doesn't have it. */
  usedSentence: (usage: Usage) => string;
  /** What closes with it, and what to settle first. */
  closes: (usage: Usage) => Closing[];
  /** Where to begin once it's open. */
  start: { name: string; text: string; label: string; href: string };
};

export const MODULES: Record<ModuleKey, ModuleCopy> = {
  payroll: {
    icon: WalletIcon,
    name: "Payroll",
    word: "payroll",
    features: ["Payroll and payslips", "PAYE, pension and NHF, if you use them", "Salary advances"],
    used: ({ payroll, salaryAdvances }) =>
      payroll.runs
        ? `${count(payroll.runs, "pay run")} so far`
        : salaryAdvances.people
          ? `${count(salaryAdvances.people, "salary advance")} being paid back`
          : null,
    usedSentence: ({ payroll }) =>
      payroll.lastRunOn ? `You ran payroll on ${day(payroll.lastRunOn)}.` : "You use payroll.",
    closes: ({ payroll, salaryAdvances }) => [
      {
        icon: WalletIcon,
        name: "Payroll and payslips",
        text: payroll.runs
          ? `${count(payroll.runs, "pay run")}. Run the next one somewhere else.`
          : "You haven’t run payroll here.",
      },
      ...(salaryAdvances.people
        ? [
            {
              icon: WalletIcon,
              name: "Salary advances",
              text: `${count(salaryAdvances.people, "person is", "people are")} still paying back, ${naira(salaryAdvances.owedNGN)} in all.`,
              needsLook: true,
            },
          ]
        : []),
    ],
    start: {
      name: "Payroll",
      text: "Add salaries, then run your first month.",
      label: "Set up payroll",
      href: "/dashboard/payroll/overview",
    },
  },
  expenses: {
    icon: ReceiptIcon,
    name: "Reimbursements",
    word: "reimbursements",
    features: ["Reimbursements"],
    used: ({ reimbursements }) => (reimbursements.all ? `${count(reimbursements.all, "claim")} so far` : null),
    usedSentence: ({ reimbursements }) => `You have ${count(reimbursements.all, "reimbursement")}.`,
    closes: ({ reimbursements }) => [
      {
        icon: ReceiptIcon,
        name: "Reimbursements",
        text: reimbursements.waiting
          ? `${count(reimbursements.waiting, "is", "are")} waiting for approval. Settle ${reimbursements.waiting === 1 ? "it" : "them"} first.`
          : reimbursements.all
            ? `${count(reimbursements.all, "claim")}, none waiting.`
            : "No claims yet.",
        needsLook: reimbursements.waiting > 0,
      },
    ],
    start: {
      name: "Reimbursements",
      text: "Staff send in what they’ve spent, and you approve it.",
      label: "Open reimbursements",
      href: "/dashboard/expenses",
    },
  },
  assets: {
    icon: BoxIcon,
    name: "Assets",
    word: "assets",
    features: ["Assets"],
    used: ({ assets }) => (assets ? `${count(assets, "item")} on the register` : null),
    usedSentence: ({ assets }) => `You have ${count(assets, "item")} on your asset register.`,
    closes: ({ assets }) => [
      {
        icon: BoxIcon,
        name: "Assets",
        text: assets ? `${count(assets, "item")} on the register.` : "Nothing on the register yet.",
      },
    ],
    start: {
      name: "Assets",
      text: "Keep track of who has which laptop, phone or car.",
      label: "Add an asset",
      href: "/dashboard/assets",
    },
  },
  recruitment: {
    icon: BriefcaseIcon,
    name: "Hiring",
    word: "hiring",
    features: ["Hiring, from job post to offer"],
    used: ({ jobs }) => (jobs ? `${count(jobs, "job")} added` : null),
    usedSentence: ({ jobs }) => `You have ${count(jobs, "job")} in Hiring.`,
    closes: ({ jobs }) => [
      {
        icon: BriefcaseIcon,
        name: "Hiring",
        text: jobs ? `${count(jobs, "job")} and everyone who applied.` : "No jobs yet.",
      },
    ],
    start: {
      name: "Hiring",
      text: "Post a job and follow each candidate to an offer.",
      label: "Post a job",
      href: "/dashboard/recruitment/jobs",
    },
  },
  performance: {
    icon: TargetIcon,
    name: "Goals and appraisals",
    word: "appraisals",
    features: ["Goals, KPIs and appraisals", "1-on-1s and feedback"],
    used: ({ performance }) =>
      performance.goals || performance.appraisals
        ? [
            performance.goals ? count(performance.goals, "goal") : null,
            performance.appraisals ? count(performance.appraisals, "appraisal") : null,
          ]
            .filter(Boolean)
            .join(", ")
        : null,
    usedSentence: () => "You use goals and appraisals.",
    closes: ({ performance }) => [
      {
        icon: TargetIcon,
        name: "Goals and appraisals",
        text:
          performance.goals || performance.appraisals
            ? `${count(performance.goals, "goal")} and ${count(performance.appraisals, "appraisal")}, with 1-on-1s and feedback.`
            : "No goals or appraisals yet.",
      },
    ],
    start: {
      name: "Goals and appraisals",
      text: "Set goals, then review them with each person.",
      label: "Set up goals",
      href: "/dashboard/performance/objectives",
    },
  },
  benefits: {
    icon: GiftIcon,
    name: "Benefits",
    word: "benefits",
    features: ["Benefits"],
    used: ({ benefits }) => (benefits ? `${count(benefits, "benefit")} on offer` : null),
    usedSentence: ({ benefits }) => `You offer ${count(benefits, "benefit")}.`,
    closes: ({ benefits }) => [
      {
        icon: GiftIcon,
        name: "Benefits",
        text: benefits ? `${count(benefits, "benefit")} your staff can join.` : "None added yet.",
      },
    ],
    start: {
      name: "Benefits",
      text: "Add the plans your staff can join.",
      label: "Add a benefit",
      href: "/dashboard/benefits",
    },
  },
};

export const MODULE_ORDER = Object.keys(MODULES) as ModuleKey[];

const byRank = (a: Plan, b: Plan) => a.rank - b.rank;

/** The plans with a price, cheapest first. Enterprise is agreed by talking. */
export const pricedPlans = (plans: Plan[]) =>
  plans.filter((plan) => plan.pricePerEmployeeNGN !== null).sort(byRank);

export const agreedPlan = (plans: Plan[]) =>
  plans.find((plan) => plan.pricePerEmployeeNGN === null) ?? null;

export const has = (plan: Plan, module: ModuleKey) => plan.modules.some(({ key }) => key === module);

/** The next plan down, whose card this one builds on. */
export const planBelow = (plan: Plan, plans: Plan[]) =>
  pricedPlans(plans)
    .filter((other) => other.rank < plan.rank)
    .pop() ?? null;

export const planAbove = (plan: Plan, plans: Plan[]) =>
  pricedPlans(plans).find((other) => other.rank > plan.rank) ?? null;

/** What this plan has that the other doesn't. */
export const extraModules = (plan: Plan, other: Plan | null) =>
  MODULE_ORDER.filter((key) => has(plan, key) && !(other && has(other, key)));

/** The lines on a plan's card: the core, or what it adds to the one below. */
export function planLines(plan: Plan, below: Plan | null) {
  const added = extraModules(plan, below).flatMap((key) => MODULES[key].features);
  return below ? added : [...CORE, ...added];
}

export const modulesInUse = (usage: Usage) =>
  MODULE_ORDER.filter((key) => MODULES[key].used(usage) !== null);

/** The cheapest plan with everything the company has used. */
export function planThatFits(plans: Plan[], usage: Usage) {
  const priced = pricedPlans(plans);
  const used = modulesInUse(usage);
  return priced.find((plan) => used.every((key) => has(plan, key))) ?? priced[priced.length - 1] ?? null;
}

/** "Growth and Pro", or "Every plan" */
export function plansWith(plans: Plan[], module: ModuleKey) {
  const priced = pricedPlans(plans);
  const names = priced.filter((plan) => has(plan, module)).map((plan) => plan.name);
  if (names.length === priced.length) return "Every plan";
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** What follows a plan's price, so nobody's surprised by the bill. */
export const plusVat = (vatPercent: number) => (vatPercent ? " plus VAT" : "");

/** "₦1,500 for each person a month", or the minimum if that's more. */
export function priceLine(plan: Plan, headcount: number, vatPercent: number) {
  if (plan.pricePerEmployeeNGN === null) return "A price agreed with you";
  const minimum = plan.minimumMonthlyNGN ?? 0;
  const price =
    minimum > plan.pricePerEmployeeNGN * headcount
      ? `The plan’s minimum, ${naira(minimum)} a month`
      : `${naira(plan.pricePerEmployeeNGN)} for each person a month`;
  return price + plusVat(vatPercent);
}

export const optionFor = (options: PlanOptions | undefined, planKey: string, cycle: BillingCycle) =>
  options?.options.find((o) => o.planKey === planKey && o.billingCycle === cycle) ?? null;

export const isPay = (option: PlanOption | null): option is Extract<PlanOption, { action: "pay" }> =>
  option?.action === "pay";

/** The checkout for a bill they said they'd transfer for, by card. Null when they can't. */
export function cardInstead(
  { canPay, online, plans, nextPayment }: BillingOverview,
  bill: Pick<Payment, "kind" | "planName" | "billingCycle">,
) {
  if (!canPay || !online) return null;
  const sameAsNext =
    nextPayment?.planName === bill.planName && nextPayment?.billingCycle === bill.billingCycle;
  const plan = plans.find(({ name }) => name === bill.planName);
  const what =
    (bill.kind === "renewal" && sameAsNext) || !plan
      ? "renew=1"
      : `plan=${plan.key}&cycle=${bill.billingCycle ?? "monthly"}`;
  return `${BILLING_HOME}/checkout?${what}&with=card`;
}
