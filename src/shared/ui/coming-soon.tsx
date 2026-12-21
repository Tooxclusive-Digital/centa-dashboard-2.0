import { SectionCard } from "./page-container";

/** A page or settings tab that isn't built yet. */
export function ComingSoon({ title = "Coming soon", description }: { title?: string; description: string }) {
  return (
    <SectionCard className="flex flex-col items-center px-6 py-14 text-center">
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-2">{description}</p>
    </SectionCard>
  );
}
