export const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

const NOUNS = {
  departments: ["department", "departments"],
  jobRoles: ["job role", "job roles"],
  locations: ["location", "locations"],
} as const;

/** "2 departments and 1 job role"; empty when there are none. */
export function namesCount(counts: Record<keyof typeof NOUNS, number>) {
  const parts = (Object.keys(NOUNS) as (keyof typeof NOUNS)[])
    .filter((list) => counts[list] > 0)
    .map((list) => `${counts[list]} ${NOUNS[list][counts[list] === 1 ? 0 : 1]}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : (parts[0] ?? "");
}
