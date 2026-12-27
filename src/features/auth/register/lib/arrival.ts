/**
 * How this person reached the sign-up page, sent with the new account so
 * CentaHR knows which ad or link brought each company. centahr.com adds it to
 * its sign-up links; an ad or a shared link can also open this page directly.
 * Nothing is saved on the visitor's device.
 */

const LABELS = {
  utm_source: "source",
  utm_medium: "medium",
  utm_campaign: "campaign",
  utm_content: "content",
  utm_term: "term",
} as const;

/** Ad networks add one of these to a click. The value identifies the click, so only its name is sent. */
const AD_CLICKS = [
  "gclid",
  "gbraid",
  "wbraid",
  "gad_source",
  "gad_campaignid",
  "li_fat_id",
  "twclid",
  "ttclid",
  "msclkid",
  "fbclid",
];

const LONGEST = 100;

export type Arrival = {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
  /** The ad network's click, e.g. "gclid". */
  click?: string;
  /** The site that sent them, e.g. "linkedin.com". */
  via?: string;
  /** The first page they opened, e.g. "/pricing". */
  page?: string;
};

function hostOf(address: string): string {
  try {
    return new URL(address).hostname;
  } catch {
    return "";
  }
}

export function readArrival(href: string, referrer: string): Arrival {
  const url = new URL(href);
  const value = (name: string) =>
    url.searchParams.get(name)?.trim().slice(0, LONGEST) || undefined;

  const arrival: Arrival = {};
  for (const [label, name] of Object.entries(LABELS)) {
    arrival[name as keyof Arrival] = value(label);
  }
  arrival.click = AD_CLICKS.find((click) => url.searchParams.has(click));

  const page = value("page");
  arrival.page = page ?? url.pathname;

  const sender = hostOf(referrer).slice(0, LONGEST);
  if (value("via")) arrival.via = value("via");
  // With a page, the link came from centahr.com, which has already said who sent them, if anyone.
  else if (!page && sender && sender !== url.hostname) arrival.via = sender;
  return arrival;
}

let first: Arrival | undefined;

/** Read once, as the page opens, so moving between log in and sign up doesn't lose it. */
export function signupArrival(): Arrival {
  first ??= readArrival(window.location.href, document.referrer);
  return first;
}
