import { SpinnerIcon } from "@/shared/ui/icons";

import { Stage, type StageExit } from "./stage";

/** The stage while its lesson loads, so the page behind never shows through. */
export function StageLoading({ title, exit }: { title: string; exit: StageExit }) {
  return (
    <Stage title={title} exit={exit}>
      <div role="status" className="flex flex-1 items-center justify-center">
        <SpinnerIcon className="size-7 animate-spin text-cream/70" />
        <span className="sr-only">Loading the lesson</span>
      </div>
    </Stage>
  );
}
