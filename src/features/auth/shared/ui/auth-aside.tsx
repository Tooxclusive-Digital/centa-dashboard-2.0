import * as React from "react";

import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import {
  CalendarIcon,
  CheckIcon,
  MailIcon,
  ReceiptIcon,
  ShieldCheckIcon,
} from "@/shared/ui/icons";

export type AuthAsideVariant =
  | "welcome"
  | "setup"
  | "invite"
  | "verify"
  | "recovery"
  | "recovery-sent"
  | "reset"
  | "expired";

/* ----------------------------------------------------------------------------
 * Building blocks for the floating "people moment" cards
 * ------------------------------------------------------------------------- */

const AVATAR_TONES = {
  peach: "bg-[#FFE3D3] text-[#8A3A12]",
  lilac: "bg-[#ECE8FF] text-[#4B3AA8]",
  mint: "bg-[#E2F4EA] text-[#166443]",
} as const;

type AvatarTone = keyof typeof AVATAR_TONES;

function Avatar({ initials, tone }: { initials: string; tone: AvatarTone }) {
  return (
    <div
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full text-[15px] font-bold",
        AVATAR_TONES[tone],
      )}
    >
      {initials}
    </div>
  );
}

function AvatarStack() {
  const people: { initials: string; tone: AvatarTone }[] = [
    { initials: "TA", tone: "peach" },
    { initials: "CE", tone: "lilac" },
    { initials: "OB", tone: "mint" },
  ];
  return (
    <div className="flex shrink-0">
      {people.map(({ initials, tone }, i) => (
        <span
          key={initials}
          className={cn(
            "flex size-9 items-center justify-center rounded-full border-2 border-white text-xs font-bold",
            AVATAR_TONES[tone],
            i > 0 && "-ml-2.5",
          )}
        >
          {initials}
        </span>
      ))}
    </div>
  );
}

const ICON_TONES = {
  teal: "bg-primary-soft text-primary",
  coral: "bg-[#FFE8EA] text-[#C42A40]",
} as const;

function IconBadge({
  icon: Icon,
  tone = "teal",
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone?: keyof typeof ICON_TONES;
}) {
  return (
    <div
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-xl",
        ICON_TONES[tone],
      )}
    >
      <Icon className="size-[22px]" />
    </div>
  );
}

function MomentCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3.5 rounded-[18px] bg-white px-4 py-3.5 text-ink shadow-[0_18px_40px_rgba(2,24,28,0.32)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

function CardText({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-[15px] font-semibold">{title}</span>
      <span className="text-[13px] text-[#5B6774]">{subtitle}</span>
    </div>
  );
}

function NewDot() {
  return <span className="size-2.5 shrink-0 rounded-full bg-coral" />;
}

function Headline({
  title,
  body,
  size = "md",
}: {
  title: string;
  body: string;
  size?: "md" | "lg";
}) {
  return (
    <div className="relative z-10 flex max-w-[460px] flex-col gap-3.5">
      <h2
        className={cn(
          "font-display font-semibold tracking-[-0.03em] text-cream",
          size === "lg"
            ? "text-[48px] leading-[1.02]"
            : "text-[44px] leading-[1.04]",
        )}
      >
        {title}
      </h2>
      <p className="text-base leading-[1.55] text-panel-ink">{body}</p>
    </div>
  );
}

const MODULES = ["Payroll", "Leave", "Onboarding", "Performance", "Recruitment"];

/* ----------------------------------------------------------------------------
 * Panel content per variant
 * ------------------------------------------------------------------------- */

function WelcomeContent() {
  return (
    <>
      <BrandRing className="-right-[210px] top-1/2 -mt-[300px] size-[560px]" />

      <ul
        aria-label="What you can do in Centa"
        className="relative z-10 flex max-w-[420px] flex-wrap gap-2"
      >
        {MODULES.map((m) => (
          <li
            key={m}
            className="rounded-full border border-white/14 bg-white/8 px-3 py-[7px] text-[13px] font-medium text-[#E4EFEE]"
          >
            {m}
          </li>
        ))}
      </ul>

      <div
        aria-hidden="true"
        className="relative z-10 flex w-full max-w-[420px] flex-col gap-3.5 [@media(max-height:760px)]:hidden"
      >
        <MomentCard className="max-w-[360px] -rotate-2">
          <Avatar initials="TA" tone="peach" />
          <CardText title="Tolu Adeyemi" subtitle="Annual leave · 17–21 Nov" />
          <span className="shrink-0 rounded-full bg-[#E2F4EA] px-2.5 py-[5px] text-xs font-semibold text-[#166443]">
            Approved
          </span>
        </MomentCard>

        <MomentCard className="ml-12 max-w-[360px] rotate-[1.5deg]">
          <IconBadge icon={ReceiptIcon} />
          <CardText
            title="November payslips are ready"
            subtitle="Shared with your team"
          />
          <NewDot />
        </MomentCard>

        <MomentCard className="ml-4 max-w-[360px] -rotate-1 flex-col items-stretch gap-3 p-4">
          <div className="flex items-center gap-3.5">
            <Avatar initials="CE" tone="lilac" />
            <CardText
              title="Chidi Eze joins Product today"
              subtitle="Onboarding · 4 of 6 tasks done"
            />
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#EDF0F2]">
            <div className="h-1.5 w-[66%] rounded-full bg-primary" />
          </div>
        </MomentCard>
      </div>

      <Headline
        title="Powering payroll, empowering people."
        body="One home for your people — from their first day to every payday."
      />
    </>
  );
}

function SetupContent() {
  const steps = [
    { label: "Create your account", state: "done" },
    { label: "Add your company details", state: "current" },
    { label: "Invite your people", state: "todo" },
    { label: "Run your first payroll", state: "todo" },
  ] as const;

  return (
    <>
      <BrandRing className="-right-[250px] -top-[230px] size-[620px]" />

      <div
        aria-hidden="true"
        className="relative z-10 flex w-full max-w-[420px] flex-col gap-4 [@media(max-height:760px)]:hidden"
      >
        <div className="flex max-w-[380px] -rotate-[1.5deg] flex-col gap-4 rounded-[20px] bg-white p-5 text-ink shadow-[0_18px_40px_rgba(2,24,28,0.32)]">
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-lg font-semibold tracking-[-0.01em]">
              Get Centa ready
            </span>
            <span className="rounded-full bg-primary-soft px-2.5 py-[5px] text-xs font-semibold text-primary">
              1 of 4
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {steps.map(({ label, state }) => (
              <div
                key={label}
                className={cn(
                  "flex items-center gap-3 text-[15px]",
                  state === "done" && "text-ink-3 line-through",
                  state === "current" && "font-semibold text-ink",
                  state === "todo" && "text-ink-2",
                )}
              >
                {state === "done" ? (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                    <CheckIcon className="size-3.5" strokeWidth={3} />
                  </span>
                ) : (
                  <span
                    className={cn(
                      "size-6 shrink-0 rounded-full border-2",
                      state === "current"
                        ? "border-primary"
                        : "border-line",
                    )}
                  />
                )}
                {label}
              </div>
            ))}
          </div>
        </div>

        <MomentCard className="ml-[72px] max-w-[300px] rotate-2">
          <AvatarStack />
          <CardText
            title="Your team, in one place"
            subtitle="Invite them whenever you’re ready"
          />
        </MomentCard>
      </div>

      <Headline
        title="Your people and payroll, finally together."
        body="Create your workspace now and bring your team in whenever you’re ready."
      />
    </>
  );
}

function InviteContent() {
  return (
    <>
      <BrandRing className="-right-[250px] -top-[230px] size-[620px]" />

      <div
        aria-hidden="true"
        className="relative z-10 flex w-full max-w-[420px] flex-col gap-4 [@media(max-height:760px)]:hidden"
      >
        <MomentCard className="max-w-[360px] -rotate-2">
          <AvatarStack />
          <CardText
            title="Your colleagues are here"
            subtitle="Join them on Centa"
          />
        </MomentCard>

        <MomentCard className="ml-14 max-w-[340px] rotate-[1.5deg]">
          <IconBadge icon={CalendarIcon} />
          <CardText
            title="Leave, payslips and approvals"
            subtitle="In one place, from day one"
          />
        </MomentCard>
      </div>

      <Headline
        title="Your team is waiting."
        body="One home for your people — from their first day to every payday."
      />
    </>
  );
}

const SIMPLE_CONTENT: Record<
  "verify" | "recovery" | "recovery-sent" | "reset" | "expired",
  {
    title: string;
    body: string;
    card?: {
      icon: React.ComponentType<{ className?: string }>;
      tone: keyof typeof ICON_TONES;
      title: string;
      subtitle: string;
      dot?: boolean;
      maxWidth: string;
    };
  }
> = {
  verify: {
    title: "Almost there.",
    body: "Verify your email and you’ll be setting up your workspace in a moment.",
    card: {
      icon: MailIcon,
      tone: "coral",
      title: "Your Centa verification code",
      subtitle: "From Centa · Just now",
      dot: true,
      maxWidth: "max-w-[340px]",
    },
  },
  recovery: {
    title: "Locked out? It happens.",
    body: "We’ll help you get back into your workspace.",
    card: {
      icon: ShieldCheckIcon,
      tone: "teal",
      title: "Your account stays protected",
      subtitle: "Reset links work once, then expire",
      maxWidth: "max-w-[360px]",
    },
  },
  "recovery-sent": {
    title: "Locked out? It happens.",
    body: "We’ll help you get back into your workspace.",
    card: {
      icon: MailIcon,
      tone: "coral",
      title: "Reset your Centa password",
      subtitle: "From Centa · Just now",
      dot: true,
      maxWidth: "max-w-[360px]",
    },
  },
  reset: {
    title: "Nearly back in.",
    body: "Set your new password and you’ll be straight back to your workspace.",
    card: {
      icon: ShieldCheckIcon,
      tone: "teal",
      title: "Your account stays protected",
      subtitle: "Reset links work once, then expire",
      maxWidth: "max-w-[360px]",
    },
  },
  expired: {
    title: "Short-lived links keep your account safe.",
    body: "Grab a fresh one and you’ll be on your way.",
  },
};

function SimpleContent({ variant }: { variant: keyof typeof SIMPLE_CONTENT }) {
  const { title, body, card } = SIMPLE_CONTENT[variant];
  return (
    <>
      <BrandRing className="-bottom-[300px] -right-[280px] size-[760px]" />
      <Headline title={title} body={body} size="lg" />
      {card ? (
        <MomentCard
          className={cn(
            "relative z-10 mb-[120px] -rotate-2 [@media(max-height:760px)]:hidden",
            card.maxWidth,
          )}
        >
          <IconBadge icon={card.icon} tone={card.tone} />
          <CardText title={card.title} subtitle={card.subtitle} />
          {card.dot ? <NewDot /> : null}
        </MomentCard>
      ) : null}
    </>
  );
}

/* ----------------------------------------------------------------------------
 * The panel itself
 * ------------------------------------------------------------------------- */

export function AuthAside({ variant }: { variant: AuthAsideVariant }) {
  const isSimple =
    variant !== "welcome" && variant !== "setup" && variant !== "invite";

  return (
    <aside
      aria-label="About Centa"
      className={cn(
        "relative hidden overflow-hidden rounded-[28px] bg-panel text-[#F4F1EA]",
        "lg:sticky lg:top-4 lg:flex lg:h-[calc(100dvh-2rem)] lg:min-h-[600px] lg:min-w-0 lg:flex-[1_1_480px] lg:flex-col lg:self-start",
        variant === "welcome" && "justify-between gap-10 p-12",
        (variant === "setup" || variant === "invite") &&
          "justify-center gap-14 p-12",
        isSimple && "gap-10 px-12 py-14",
        isSimple && (variant === "expired" ? "justify-start" : "justify-between"),
      )}
    >
      {variant === "welcome" ? <WelcomeContent /> : null}
      {variant === "setup" ? <SetupContent /> : null}
      {variant === "invite" ? <InviteContent /> : null}
      {isSimple ? (
        <SimpleContent variant={variant as keyof typeof SIMPLE_CONTENT} />
      ) : null}
    </aside>
  );
}
