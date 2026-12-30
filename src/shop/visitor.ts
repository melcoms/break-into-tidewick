// Somebody with a browser: keeps cookies, and follows redirects.
import { type Exchange, type Fields, SHOP, type Visit } from "./http.ts";
import type { Shop } from "./shop.ts";

const MOST_REDIRECTS = 5;

export class Visitor {
  readonly #shop: Shop;
  readonly cookies: Fields = {};

  constructor(shop: Shop, session?: string) {
    this.#shop = shop;
    if (session) this.cookies.session = session;
  }

  /** Goes to an address, and on to wherever that leads. The last exchange is the page to show. */
  go(visit: Visit): Exchange[] {
    const exchanges: Exchange[] = [];
    let next: Visit | undefined = visit;
    while (next && exchanges.length <= MOST_REDIRECTS) {
      const answer = this.#shop.answer(next, this.cookies);
      exchanges.push({ visit: next, answer });
      if (answer.setCookie) this.cookies[answer.setCookie.name] = answer.setCookie.value;
      next = answer.location
        ? { method: "GET", url: new URL(answer.location, next.url).href }
        : undefined;
    }
    return exchanges;
  }

  get(address: string): Exchange[] {
    return this.go({ method: "GET", url: new URL(address, SHOP).href });
  }

  post(address: string, form: Fields): Exchange[] {
    return this.go({ method: "POST", url: new URL(address, SHOP).href, form });
  }
}
