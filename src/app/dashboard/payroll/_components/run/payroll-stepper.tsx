import { Stepper } from "@/shared/ui/stepper";

const STEPS = ["Start", "Review", "Approve", "Pay"];

/** Where this pay run has got to. `current` past the last step means finished. */
export function PayrollStepper({ current }: { current: number }) {
  return <Stepper steps={STEPS} current={current} label="Pay run steps" />;
}
