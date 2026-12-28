export type officeLocation = {
  id: string;
  name: string;
  /** Head Office starts with only a name and a country. */
  country: string | null;
  street: string | null;
  city: string | null;
  state: string | null;
  postalCode?: string | null;
  longitude: number | string | null;
  latitude: number | string | null;
  /** Google's name for the place, while the pin sits where Google put it. */
  googlePlaceId?: string | null;
  locationType: "OFFICE" | "HOME" | "REMOTE";
};
