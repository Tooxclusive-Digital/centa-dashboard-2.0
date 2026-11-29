import { useState } from "react";

import { formatKpiValue, type Kpi } from "@/features/kpis/kpi";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Slider } from "@/shared/ui/slider";
import { Textarea } from "@/shared/ui/textarea";

interface ProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  goalId: string | number;
  /** The latest progress, to start the slider from. */
  progress?: number;
  /** Set for a measured task: the check-in logs the figure so far. */
  kpi?: Kpi | null;
}

/** How far a figure is from start to target, as the server works it out. */
function progressFor(kpi: Kpi, value: number) {
  const span = kpi.direction === "increase" ? kpi.target - kpi.start : kpi.start - kpi.target;
  const moved = kpi.direction === "increase" ? value - kpi.start : kpi.start - value;
  if (span <= 0) return moved >= 0 ? 100 : 0;
  return Math.min(100, Math.max(0, Math.round((moved / span) * 100)));
}

/**
 * A check-in. A milestone task moves its percentage on; a measured task
 * logs the figure so far, which can go down as well as up.
 */
export function ProgressModal({ isOpen, onClose, ...props }: ProgressModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        {/* Mounted on each open, so it starts from the latest figures. */}
        <ProgressForm onClose={onClose} {...props} />
      </DialogContent>
    </Dialog>
  );
}

function ProgressForm({ onClose, goalId, progress: latest = 0, kpi }: Omit<ProgressModalProps, "isOpen">) {
  const [progress, setProgress] = useState(latest);
  const [value, setValue] = useState(kpi?.actual != null ? String(kpi.actual) : "");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = useCreateMutation({
    endpoint: `/api/performance-goals/${goalId}/progress`,
    successMessage: kpi ? "Figure logged" : "Progress updated",
    refetchKey: "goal goals kpis",
  });

  const figure = value.trim() === "" ? NaN : Number(value);
  const submit = async () => {
    setError(null);
    if (kpi && !Number.isFinite(figure)) return setError("Enter the figure so far.");
    setSaving(true);
    const saved = await save(
      kpi ? { value: figure, note: note || undefined } : { progress, note: note || undefined },
      (message) => setError(message),
    );
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{kpi ? "Log the figure so far" : "Add progress"}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        {kpi ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="kpi-value">Figure so far (target {formatKpiValue(kpi.unit, kpi.target)})</Label>
            <Input
              id="kpi-value"
              type="number"
              inputMode="decimal"
              step="any"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              autoFocus
            />
            <p className="text-[13px] text-ink-3">
              {Number.isFinite(figure)
                ? `${formatKpiValue(kpi.unit, figure)}: ${progressFor(kpi, figure)}% of the way to target`
                : kpi.actual != null
                  ? `Last logged: ${formatKpiValue(kpi.unit, kpi.actual)}`
                  : `Started at ${formatKpiValue(kpi.unit, kpi.start)}`}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-ink">Progress: {progress}%</p>
            <Slider min={0} max={100} step={1} value={[progress]} onValueChange={(next) => setProgress(next[0])} />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor="progress-note">Note</Label>
          <Textarea
            id="progress-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Optional"
            className="h-28 resize-none"
          />
        </div>
        {error ? <p className="text-sm text-danger-ink">{error}</p> : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={saving}>
          {kpi ? "Log figure" : "Save progress"}
        </Button>
      </DialogFooter>
    </>
  );
}
