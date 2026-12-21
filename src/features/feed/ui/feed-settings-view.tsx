"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { PILL_BASE, PILL_IDLE } from "@/shared/ui/filter-pills";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlusIcon, TrashIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import {
  useCompanyValues,
  useFeedSettings,
  type CompanyValue,
  type FeedSettings,
} from "../api";

const MAX_VALUES = 10;
const STARTER_VALUES = [
  "Ownership",
  "Teamwork",
  "Customer first",
  "Integrity",
  "Excellence",
  "Kindness",
];

const AUTOMATIC: { name: keyof FeedSettings; label: string; hint: string }[] = [
  {
    name: "birthdays",
    label: "Birthdays",
    hint: "Posted at 8am on the day, for anyone with a date of birth on their profile. Ages are never shown, and anyone can hide their own birthday.",
  },
  {
    name: "anniversaries",
    label: "Work anniversaries",
    hint: "Posted on the day someone completes another year, with how many.",
  },
  {
    name: "welcomes",
    label: "New starters",
    hint: "Posted on someone’s first day, with their role and team.",
  },
];

type FeedSettingsPart = "posts" | "shoutouts" | "values";

const PART_TITLES: Record<FeedSettingsPart, string> = {
  posts: "Automatic posts",
  shoutouts: "Shoutouts",
  values: "Company values",
};

/**
 * The feed's switches and the values a shoutout can name. Culture settings
 * shows one part per tab; without `part`, all of them.
 */
export function FeedSettingsView({ part }: { part?: FeedSettingsPart }) {
  return (
    <>
      <PageHeader title={part ? PART_TITLES[part] : "Feed and celebrations"} />
      <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
        {part !== "values" ? <Switches only={part} /> : null}
        {!part || part === "values" ? <Values /> : null}
      </div>
    </>
  );
}

function Switches({ only }: { only?: "posts" | "shoutouts" }) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: state, isPending, refetch } = useFeedSettings();

  if (isPending) return <Skeleton className="h-[320px] rounded-[20px]" />;
  if (!state)
    return (
      <LoadError
        message="These settings didn’t load."
        onRetry={() => refetch()}
      />
    );

  // The switch moves at once; it moves back if the save fails.
  const toggle = async (name: keyof FeedSettings, next: boolean) => {
    const set = (on: boolean) =>
      queryClient.setQueryData<FeedSettings>(["feed-settings"], (s) =>
        s ? { ...s, [name]: on } : s,
      );
    set(next);
    try {
      const res = await axios.patch("/api/feed/settings", { [name]: next });
      queryClient.setQueryData(["feed-settings"], res.data.data);
      toast.success("Setting saved");
    } catch (error) {
      set(!next);
      toast.error(extractErrorMessage(error) || "That didn’t save. Try again.");
    }
  };

  return (
    <>
      {only === "shoutouts" ? null : (
        <DashboardCard
          title="Automatic posts"
          description="Centa posts these to the feed for you, and tells the person and their team."
        >
          <div>
            {AUTOMATIC.map(({ name, label, hint }) => (
              <SettingRow
                key={name}
                label={label}
                hint={hint}
                htmlFor={`feed_${name}`}
              >
                <Switch
                  id={`feed_${name}`}
                  checked={state[name]}
                  onCheckedChange={(next) => toggle(name, next)}
                />
              </SettingRow>
            ))}
          </div>
        </DashboardCard>
      )}

      {only === "posts" ? null : (
        <DashboardCard title="Shoutouts">
          <div>
            <SettingRow
              label="Let people give shoutouts"
              hint="Anyone can thank a colleague in the feed. The shoutout also counts as praise in that person’s feedback, which their manager sees."
              htmlFor="feed_shoutouts"
            >
              <Switch
                id="feed_shoutouts"
                checked={state.shoutouts}
                onCheckedChange={(next) => toggle("shoutouts", next)}
              />
            </SettingRow>
          </div>
        </DashboardCard>
      )}
    </>
  );
}

function Values() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data, isPending, refetch } = useCompanyValues();
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);

  const values = data ?? [];
  const full = values.length >= MAX_VALUES;
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["company-values"] });

  const add = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || full) return;
    setAdding(true);
    try {
      await axios.post("/api/feed/values", { name: trimmed });
      setDraft("");
      await refresh();
    } catch (error) {
      toast.error(extractErrorMessage(error) || "That didn’t save. Try again.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <DashboardCard
      title="Company values"
      description={`Someone giving a shoutout can pick one, and each person’s profile counts them. Up to ${MAX_VALUES}.`}
    >
      {isPending ? (
        <Skeleton className="h-[120px] rounded-2xl" />
      ) : !data ? (
        <LoadError
          message="Your values didn’t load."
          onRetry={() => refetch()}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {values.length ? (
            <ul className="flex flex-col">
              {values.map((value) => (
                // Keyed on what's saved, so a saved change restarts the fields.
                <ValueRow
                  key={`${value.id}:${value.name}:${value.description ?? ""}`}
                  value={value}
                  onChanged={refresh}
                />
              ))}
            </ul>
          ) : (
            <div className="flex flex-col gap-3">
              <EmptyNote>
                No values yet. Add your own, or start with one of these.
              </EmptyNote>
              <div className="flex flex-wrap gap-1.5">
                {STARTER_VALUES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    disabled={adding}
                    onClick={() => add(name)}
                    className={cn(
                      PILL_BASE,
                      PILL_IDLE,
                      focusRing,
                      "disabled:opacity-50",
                    )}
                  >
                    <PlusIcon className="size-3.5" />
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {full ? (
            <p className="text-[13px] text-ink-3">
              That’s {MAX_VALUES}. Remove one to add another.
            </p>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void add(draft);
              }}
            >
              <Input
                aria-label="New value"
                placeholder="Add a value, such as “Ownership”"
                value={draft}
                maxLength={60}
                onChange={(event) => setDraft(event.target.value)}
                className="flex-1"
              />
              <Button
                type="submit"
                variant="outline"
                disabled={!draft.trim()}
                isLoading={adding}
              >
                Add
              </Button>
            </form>
          )}
        </div>
      )}
    </DashboardCard>
  );
}

/** A value's name and description, each saved when the field is left. */
function ValueRow({
  value,
  onChanged,
}: {
  value: CompanyValue;
  onChanged: () => void;
}) {
  const axios = useAxiosAuth();
  const [name, setName] = useState(value.name);
  const [description, setDescription] = useState(value.description ?? "");

  const save = async (patch: { name?: string; description?: string }) => {
    try {
      await axios.patch(`/api/feed/values/${value.id}`, patch);
      toast.success("Value saved");
      onChanged();
    } catch (error) {
      setName(value.name);
      setDescription(value.description ?? "");
      toast.error(extractErrorMessage(error) || "That didn’t save. Try again.");
    }
  };

  const remove = async () => {
    try {
      await axios.delete(`/api/feed/values/${value.id}`);
      toast.success("Value removed");
      onChanged();
    } catch (error) {
      throw new Error(
        extractErrorMessage(error) || "That didn’t remove. Try again.",
      );
    }
  };

  return (
    <li className="flex items-start gap-2 border-t border-line-faint py-3 first:border-t-0 first:pt-0 last:pb-0">
      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Input
          aria-label="Value name"
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => {
            const next = name.trim();
            if (!next) setName(value.name);
            else if (next !== value.name) void save({ name: next });
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          className="font-semibold"
        />
        <Input
          aria-label={`What ${value.name} means`}
          placeholder="What it means (optional)"
          value={description}
          maxLength={200}
          onChange={(event) => setDescription(event.target.value)}
          onBlur={() => {
            const next = description.trim();
            if (next !== (value.description ?? ""))
              void save({ description: next });
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </div>
      <ConfirmDialog
        title={`Remove “${value.name}”?`}
        description="It can’t be picked for new shoutouts. Shoutouts that already name it keep it."
        confirmLabel="Remove"
        onConfirm={remove}
        trigger={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${value.name}`}
            className="shrink-0 text-ink-3 hover:text-danger"
          >
            <TrashIcon className="size-[18px]" />
          </Button>
        }
      />
    </li>
  );
}
