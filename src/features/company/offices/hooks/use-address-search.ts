"use client";

import { useEffect, useRef, useState } from "react";

import { toAddress, type Address } from "../lib/address";
import { loadGoogleMaps } from "../lib/google-maps";
import type { Pin } from "../lib/position";

export type Suggestion = { id: string; title: string; detail: string; prediction: google.maps.places.PlacePrediction };

const PAUSE_MS = 300;
const MIN_LETTERS = 3;

const places = async () => {
  await loadGoogleMaps();
  return (await google.maps.importLibrary("places")) as google.maps.PlacesLibrary;
};

/** Addresses and buildings from Google, as you type. */
export function useAddressSearch(text: string) {
  const query = text.trim();
  const active = query.length >= MIN_LETTERS;
  const [answer, setAnswer] = useState<{ query: string; rows: Suggestion[]; failed: boolean } | null>(null);
  // One token covers the typing and the pick, so Google counts them as one search.
  const token = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    if (!active) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const { AutocompleteSuggestion, AutocompleteSessionToken } = await places();
        token.current ??= new AutocompleteSessionToken();
        const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: query,
          sessionToken: token.current,
          language: "en", // nearest to where they are comes first, by default
        });
        if (stale) return;
        const rows = suggestions.flatMap(({ placePrediction: prediction }) =>
          prediction
            ? [
                {
                  id: prediction.placeId,
                  title: prediction.mainText?.text ?? prediction.text.text,
                  detail: prediction.secondaryText?.text ?? "",
                  prediction,
                },
              ]
            : [],
        );
        setAnswer({ query, rows, failed: false });
      } catch {
        if (!stale) setAnswer({ query, rows: [], failed: true });
      }
    }, PAUSE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [active, query]);

  /** Where a suggestion is, and its address. Only fields on Google's cheaper rate. */
  const pick = async ({ id, title, prediction }: Suggestion): Promise<{ pin: Pin; address: Address }> => {
    const place = prediction.toPlace();
    token.current = null; // the pick ends this search
    setAnswer(null);
    await place.fetchFields({ fields: ["location", "addressComponents"] });
    if (!place.location) throw new Error("Google has no position for this place");
    const building = prediction.types.includes("establishment") ? title : "";
    const address = toAddress(place.addressComponents ?? [], building);
    return {
      pin: { ...place.location.toJSON(), placeId: id },
      address: { ...address, street: address.street || title },
    };
  };

  return {
    /** Rows stay up while the next ones load, so the list doesn't flicker. */
    rows: active ? (answer?.rows ?? []) : [],
    failed: active && answer?.query === query && answer.failed,
    searching: active && answer?.query !== query,
    pick,
  };
}
