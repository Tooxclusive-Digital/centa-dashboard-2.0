import type { Page } from "@playwright/test";

import { expect, test } from "./support/app";
import { googleAnswers, type Fake } from "./support/google-maps";

/*
 * Adding and pinning an office. Google Maps is a small stand-in here: one
 * place to find, and a map and pin the test moves by hand.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const NEW = "/dashboard/org/structure/offices/new";
const HEAD_OFFICE = "00000000-0000-4000-8000-000000000401";

const mapReady = (page: Page) => page.waitForFunction(() => Boolean((window as Fake).fakeMap && (window as Fake).fakePin));

test("a new office needs its pin, and picking a place fills in its address", async ({ page }) => {
  await googleAnswers(page);
  const saved: unknown[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/locations")) saved.push(request.postDataJSON());
  });
  await page.goto(NEW);
  await mapReady(page);

  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Lekki office");
  const address = page.getByRole("combobox", { name: "Address", exact: true });
  await address.fill("Somewhere in Lekki");
  await page.getByRole("button", { name: "Add office" }).click();
  await expect(page.getByText("Put the pin on the office first.")).toBeVisible();
  expect(saved).toEqual([]);

  await address.fill("5 Admiralty");
  await page.getByRole("option", { name: /5 Admiralty Way/ }).click();
  await expect(address).toHaveValue("5 Admiralty Way, Lekki Phase 1");
  await expect(page.getByRole("textbox", { name: "Country", exact: true })).toHaveValue("Nigeria");
  await expect(page.getByText("6.43910, 3.45320")).toBeVisible();
  await expect(page.getByText("Put the pin on the office first.")).toHaveCount(0);

  await page.getByRole("button", { name: "Add office" }).click();
  await expect.poll(() => saved).toEqual([
    {
      name: "Lekki office",
      locationType: "OFFICE",
      street: "5 Admiralty Way, Lekki Phase 1",
      city: "Lagos",
      state: "Lagos",
      country: "Nigeria",
      postalCode: "",
      latitude: 6.4391,
      longitude: 3.4532,
      googlePlaceId: "place-admiralty",
    },
  ]);
});

test("Head Office, with only a name so far, can be pinned by hand and saved", async ({ page }) => {
  await googleAnswers(page);
  const office = {
    id: HEAD_OFFICE,
    name: "Head Office",
    locationType: "OFFICE",
    street: null,
    city: null,
    state: null,
    country: "Nigeria",
    postalCode: null,
    latitude: null,
    longitude: null,
    googlePlaceId: null,
  };
  await page.route("**/backend/api/locations", (route) =>
    route.fulfill({ json: { status: "success", data: [office] } }),
  );
  await page.goto(`/dashboard/org/structure/offices/${HEAD_OFFICE}/edit`);
  await mapReady(page);
  await expect(page.getByText("No pin yet, so nobody can clock in here.")).toBeVisible();

  // Click the map, then drag the pin onto the building.
  await page.evaluate(() => (window as Fake).fakeMap?.on.click({ latLng: { toJSON: () => ({ lat: 6.6, lng: 3.35 }) } }));
  await expect(page.getByText("6.60000, 3.35000")).toBeVisible();
  await page.evaluate(() => {
    const pin = (window as Fake).fakePin;
    if (!pin) return;
    pin.position = { lat: 6.601, lng: 3.351 };
    pin.dispatchEvent(new Event("gmp-dragend"));
  });
  await expect(page.getByText("6.60100, 3.35100")).toBeVisible();

  // Their own wording stays when they don't pick a match.
  await page.getByRole("combobox", { name: "Address", exact: true }).fill("14 Allen Avenue");
  await expect(page.getByRole("option", { name: /5 Admiralty Way/ })).toBeVisible();
  const save = page.waitForRequest((request) => request.method() === "PATCH");
  await page.getByRole("button", { name: "Save changes" }).click();
  expect((await save).postDataJSON()).toMatchObject({
    name: "Head Office",
    street: "14 Allen Avenue",
    latitude: 6.601,
    longitude: 3.351,
    googlePlaceId: null,
  });
});

test("if Google turns the key down, the other map takes over", async ({ page }) => {
  await googleAnswers(page);
  await page.goto(NEW);
  await mapReady(page);
  await page.evaluate(() => (window as Window & { gm_authFailure?: () => void }).gm_authFailure?.());
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Address", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Use my location" })).toBeVisible();
});
