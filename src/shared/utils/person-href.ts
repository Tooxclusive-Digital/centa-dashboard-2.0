const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PROFILE = new RegExp(`^/dashboard/employees/${UUID}/?(?:[?#].*)?$`, "i");

/**
 * Whether a link goes to someone's staff profile. In a list of reviews,
 * tasks or requests the person is secondary: clicking the row should open
 * the record, so profile links only win when the row has nothing else.
 */
export function isPersonProfileHref(href: string | null | undefined): boolean {
  return Boolean(href && PROFILE.test(href));
}
