import { NIGERIAN_STATES } from "../config/state.data";

export type Address = { street: string; city: string; state: string; country: string; postalCode: string };

type Component = { longText: string | null; shortText: string | null; types: string[] };

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

export const isNigeria = (country: string | null | undefined) =>
  !country?.trim() || ["nigeria", "ng"].includes(country.trim().toLowerCase());

/** Google's name for a state, as our list spells it: "Lagos State" is "Lagos". */
function nigerianState(name: string) {
  if (/federal capital territory|^abuja$/i.test(name)) return "FCT";
  const wanted = plain(name.replace(/\s+state$/i, ""));
  return NIGERIAN_STATES.find((state) => plain(state) === wanted) ?? "";
}

/**
 * Google's pieces of an address, as our form's fields. `building` is the name
 * of the place picked ("Ikeja City Mall"), kept in front of its street. Leave
 * it out for a plain address, which Google spells its own way ("St", "Street").
 */
export function toAddress(components: Component[], building = ""): Address {
  const part = (...types: string[]) => {
    for (const type of types) {
      const found = components.find((component) => component.types.includes(type));
      if (found?.longText) return found.longText;
    }
    return "";
  };

  const country = part("country");
  const region = part("administrative_area_level_1");
  const city = part("locality", "postal_town", "administrative_area_level_2");
  const road = [part("street_number", "premise"), part("route")].filter(Boolean).join(" ");
  const area = part("neighborhood", "sublocality_level_1", "sublocality");

  const lines: string[] = [];
  for (const line of [building, road, area]) {
    const said = plain(lines.join(" "));
    if (line && plain(line) !== plain(city) && !said.includes(plain(line))) lines.push(line);
  }

  return {
    street: lines.join(", "),
    city,
    state: isNigeria(country) ? nigerianState(region) : region,
    country,
    postalCode: part("postal_code"),
  };
}
