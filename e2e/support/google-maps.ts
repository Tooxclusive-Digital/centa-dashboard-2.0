import type { Page } from "@playwright/test";

/** A small stand-in for Google Maps: one place to find, and a map and pin the test moves by hand. */
export type Fake = Window & {
  fakeMap?: { on: Record<string, (event: unknown) => void> };
  fakePin?: EventTarget & { position: { lat: number; lng: number } | null };
};

/**
 * Sent to the page as text, so it can only use what is inside it. No classes or
 * newer syntax: the test runner rewrites those with helpers the page lacks.
 */
export function standIn() {
  const component = (longText: string, ...types: string[]) => ({ longText, shortText: longText, types });
  const place = {
    location: { toJSON: () => ({ lat: 6.4391, lng: 3.4532 }) },
    addressComponents: [
      component("5", "street_number"),
      component("Admiralty Way", "route"),
      component("Lekki Phase 1", "neighborhood"),
      component("Lagos", "locality"),
      component("Lagos State", "administrative_area_level_1"),
      component("Nigeria", "country"),
    ],
    fetchFields: async () => ({}),
  };
  const prediction = {
    placeId: "place-admiralty",
    types: ["street_address", "geocode"],
    text: { text: "5 Admiralty Way, Lagos" },
    mainText: { text: "5 Admiralty Way" },
    secondaryText: { text: "Lekki Phase 1, Lagos" },
    toPlace: () => place,
  };
  const fake = window as unknown as Record<string, unknown> & { centaMapsReady: () => void };
  const libraries: Record<string, unknown> = {
    maps: {
      Map: function () {
        const on: Record<string, unknown> = {};
        const map = {
          on,
          addListener: (name: string, listener: unknown) => {
            on[name] = listener;
          },
          getZoom: () => 17,
          setZoom: () => {},
          setCenter: () => {},
          panTo: () => {},
        };
        fake.fakeMap = map;
        return map;
      },
      Circle: function () {
        return { setCenter: () => {}, setMap: () => {} };
      },
    },
    marker: {
      AdvancedMarkerElement: function () {
        const pin = Object.assign(new EventTarget(), { position: null, map: null });
        fake.fakePin = pin;
        return pin;
      },
    },
    places: {
      AutocompleteSessionToken: function () {},
      AutocompleteSuggestion: {
        fetchAutocompleteSuggestions: async () => ({ suggestions: [{ placePrediction: prediction }] }),
      },
    },
  };
  fake.google = {
    maps: { importLibrary: async (name: string) => libraries[name], event: { clearInstanceListeners() {} } },
  };
  fake.centaMapsReady();
}

/** Answers Google's script with the stand-in. */
export const googleAnswers = (page: Page) =>
  page.route("https://maps.googleapis.com/**", (route) =>
    route.fulfill({ contentType: "text/javascript", body: `(${standIn.toString()})()` }),
  );
