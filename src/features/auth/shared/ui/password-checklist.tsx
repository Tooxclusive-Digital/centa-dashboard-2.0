import { cn } from "@/lib/utils";

import { CheckIcon } from "@/shared/ui/icons";

/**
 * Live checklist for the password rules the backend enforces
 * (min 8 characters, confirmation must match — see password schemas).
 */
export function PasswordChecklist({
  password = "",
  confirmation = "",
}: {
  password?: string;
  confirmation?: string;
}) {
  const rules = [
    { label: "At least 8 characters", met: password.length >= 8 },
    {
      label: "Both passwords match",
      met: password.length > 0 && password === confirmation,
    },
  ];

  return (
    <ul
      aria-label="Password requirements"
      aria-live="polite"
      className="flex flex-col gap-2.5 rounded-xl bg-surface px-4 py-3.5"
    >
      {rules.map(({ label, met }) => (
        <li
          key={label}
          className={cn(
            "flex items-center gap-2.5 text-sm",
            met
              ? "font-semibold text-success-ink"
              : "font-medium text-ink-2",
          )}
        >
          {met ? (
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-white">
              <CheckIcon className="size-3" strokeWidth={3.2} />
            </span>
          ) : (
            <span className="size-5 shrink-0 rounded-full border-2 border-line-strong" />
          )}
          {label}
          <span className="sr-only">{met ? "(done)" : "(not yet)"}</span>
        </li>
      ))}
    </ul>
  );
}
