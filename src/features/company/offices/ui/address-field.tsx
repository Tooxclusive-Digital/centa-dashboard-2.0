"use client";

import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { useFormContext } from "react-hook-form";

import { cn } from "@/lib/utils";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/shared/ui/form";
import { MapPinIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";

import { useAddressSearch, type Suggestion } from "../hooks/use-address-search";
import type { Address } from "../lib/address";
import { pastedCoords, type Pin } from "../lib/position";
import type { LocationFormData } from "../schema/location.schema";

type Choice = { id: string; title: string; detail?: string; choose: () => void };

/**
 * The office's address, which finds itself as you type. Picking a match fills
 * in the rest and places the pin. Anything Google doesn't know can be typed in
 * full and kept. A pasted position or Google Maps link places the pin too.
 */
export function AddressField({ onPick }: { onPick: (pin: Pin, address?: Address) => void }) {
  const { control, setValue } = useFormContext<LocationFormData>();
  const listId = useId();
  /** What to look up: only what they type here, never an address that's already filled in. */
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [problem, setProblem] = useState("");
  const pasted = pastedCoords(typed);
  const { rows, failed, searching, pick } = useAddressSearch(pasted ? "" : typed);

  const settle = (street: string) => {
    setValue("street", street, { shouldDirty: true });
    setTyped("");
    setOpen(false);
  };

  const choose = async (row: Suggestion) => {
    settle(row.title);
    try {
      const { pin, address } = await pick(row);
      onPick(pin, address);
    } catch {
      setProblem("That place didn’t load. Try again, or click its spot on the map.");
    }
  };

  const choices: Choice[] = pasted
    ? [
        {
          id: "pasted",
          title: `Put the pin at ${pasted.lat.toFixed(5)}, ${pasted.lng.toFixed(5)}`,
          choose: () => {
            settle("");
            onPick({ ...pasted, placeId: null });
          },
        },
      ]
    : rows.map((row) => ({ id: row.id, title: row.title, detail: row.detail, choose: () => void choose(row) }));

  const nothing = !pasted && !searching && !failed && !rows.length && typed.trim().length >= 3;
  const listed = open && (choices.length > 0 || failed || nothing);
  const current = Math.min(active, choices.length - 1);
  const optionId = (index: number) => `${listId}-${index}`;

  // Escape closes the list first, not the dialog around it. Dialogs listen on
  // the document before the box hears the key, so this listens ahead of them.
  useEffect(() => {
    if (!listed) return;
    const closeList = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
    };
    window.addEventListener("keydown", closeList, true);
    return () => window.removeEventListener("keydown", closeList, true);
  }, [listed]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!listed || !choices.length || event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault(); // picks the match instead of saving the form
      choices[current].choose();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current + step + choices.length) % choices.length);
    }
  };

  return (
    <FormField
      name="street"
      control={control}
      render={({ field }) => (
        <FormItem>
          <FormLabel required>Address</FormLabel>
          <div className="relative">
            <FormControl>
              <Input
                {...field}
                onChange={(event) => {
                  field.onChange(event);
                  setTyped(event.target.value);
                  setActive(0);
                  setProblem("");
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => {
                  field.onBlur();
                  setOpen(false);
                }}
                onKeyDown={onKeyDown}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={listed}
                aria-controls={listed ? listId : undefined}
                aria-activedescendant={listed && choices.length ? optionId(current) : undefined}
                // Chrome ignores "off" on addresses. A name it doesn't know keeps its own list off ours.
                autoComplete="office-address"
                placeholder="Start typing the building or street"
                rightIcon={
                  searching ? (
                    <span
                      aria-hidden
                      className="block size-3.5 animate-spin rounded-full border-2 border-line border-t-primary"
                    />
                  ) : undefined
                }
              />
            </FormControl>
            {listed ? (
              <div
                // Keeps focus in the box, so a click on a row lands before the list closes.
                onMouseDown={(event) => event.preventDefault()}
                className="absolute inset-x-0 top-full z-20 mt-1.5 rounded-xl border border-line-soft bg-white shadow-[0_12px_32px_rgba(20,33,43,0.14)]"
              >
                <ul id={listId} role="listbox" aria-label="Matching places" className="max-h-72 overflow-y-auto p-1.5">
                  {choices.map((choice, index) => (
                    <li
                      key={choice.id}
                      id={optionId(index)}
                      role="option"
                      aria-selected={index === current}
                      onMouseMove={() => setActive(index)}
                      onClick={choice.choose}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl px-2.5 py-2",
                        index === current && "bg-tint",
                      )}
                    >
                      <MapPinIcon className="mt-0.5 size-4 shrink-0 text-ink-3" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink">{choice.title}</span>
                        {choice.detail ? (
                          <span className="block truncate text-[13px] text-ink-3">{choice.detail}</span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
                {choices.length ? null : (
                  <p role="status" className="px-4 pb-3.5 text-sm text-ink-3">
                    {failed
                      ? "The search isn’t working right now. Type the address in full, then click the office on the map."
                      : "No match. Keep what you’ve typed, then click the office on the map."}
                  </p>
                )}
                {rows.length ? (
                  // Google asks for its name beside its results, untranslated.
                  <p translate="no" className="border-t border-line-soft px-4 py-2 text-xs text-ink-3">
                    Google Maps
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
          <FormDescription>Pick a match to fill in the rest and put the pin on the map.</FormDescription>
          {problem ? (
            <p role="alert" className="text-[13px] font-medium text-danger">
              {problem}
            </p>
          ) : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
