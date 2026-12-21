/** What a slide's picture is made of, as the backend draws it (content/draw.ts there). */

export type Tone = "grey" | "blue" | "green" | "amber" | "red";

/** A `mark` is the number of the slide's point that's about this part. */
export type Tag = { text: string; tone: Tone; mark?: number };
export type ButtonPart = { text: string; main?: boolean; mark?: number };
export type Cell = string | { text?: string; small?: string; tag?: Tag; mark?: number; red?: boolean };

export type Draw =
  | { is: "head"; title: string; back?: string; tag?: Tag; buttons?: ButtonPart[] }
  | { is: "tabs" | "chips"; items: string[]; on: string; mark?: number }
  | { is: "search"; text: string; mark?: number }
  | { is: "table"; cols: string[]; rows: Cell[][]; widths?: number[] }
  | { is: "fields"; across: number; items: { label: string; value: string; hint?: string; mark?: number }[] }
  | { is: "facts"; across?: number; items: { label: string; value: string; edit?: boolean; mark?: number }[] }
  | { is: "lines"; items: { text: string; value?: string; small?: string; strong?: boolean; mark?: number }[] }
  | { is: "buttons"; items: ButtonPart[] }
  | { is: "pick"; label?: string; items: string[]; on: string; mark?: number }
  | { is: "choices"; items: { title: string; text: string; on?: boolean; mark?: number }[] }
  | { is: "checks"; items: { text: string; on?: boolean; mark?: number }[] }
  | { is: "file"; name: string; text: string; mark?: number }
  | { is: "stats"; items: { label: string; value: string; small?: string; mark?: number }[] }
  | { is: "bars"; title: string; items: { label: string; share: number; value: string }[]; mark?: number }
  | { is: "chat"; items: { from: "them" | "temi" | "us" | "note"; text: string; who?: string; mark?: number }[] }
  | { is: "note"; text: string; tone?: Tone; mark?: number }
  | { is: "tiles"; items: { name: string; price: string; stock: number }[]; mark?: number }
  | { is: "card"; title?: string; body: Draw[]; mark?: number; way?: "wrong" | "right" }
  | { is: "split"; left: Draw[]; right: Draw[] };

export type Over =
  | { as: "dialog" | "panel"; title: string; text?: string; body: Draw[]; buttons: ButtonPart[] }
  | { as: "menu"; items: { text: string; on?: boolean; red?: boolean; mark?: number }[] };

export type Picture = {
  on: "web" | "paper" | "phone" | "scene";
  /** What it shows, in words, for people who can't see it. */
  alt: string;
  path?: string;
  menu?: { items: string[]; on: string; mark?: number };
  body: Draw[];
  over?: Over[];
};
