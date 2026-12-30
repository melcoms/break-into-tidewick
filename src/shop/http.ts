// What travels between the pretend browser and the pretend shop.

export const SHOP = "https://shop.tidewickfurniture.com";
/** Belongs to a supplier, and isn't part of the test. */
export const SUPPLIER = "https://portal.haldentimber.com";

export type Fields = Record<string, string>;

/** Something the player's browser asks for. The address is always complete. */
export interface Visit {
  method: "GET" | "POST";
  url: string;
  form?: Fields;
}

/** The same visit, the way the shop's code sees it. */
export interface PageRequest {
  method: Visit["method"];
  path: string;
  query: Fields;
  form: Fields;
  cookies: Fields;
}

export interface Answer {
  status: number;
  title: string;
  html: string;
  /** Where to go next, for a redirect. */
  location?: string;
  setCookie?: { name: string; value: string };
}

export interface Exchange {
  visit: Visit;
  answer: Answer;
}

/** Fills in the rest of an address that was typed or linked in short. */
export function completeUrl(address: string, from: string = SHOP): string {
  const text = address.trim();
  const looksLikeHost = /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(text);
  return new URL(looksLikeHost ? `https://${text}` : text, from).href;
}
