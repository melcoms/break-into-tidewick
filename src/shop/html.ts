// Builds the shop's pages.
import type { Row } from "./database.ts";
import type { Answer } from "./http.ts";

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Makes a text safe to put in a page. */
export const escape = (text: unknown): string =>
  String(text ?? "").replace(/[&<>"']/g, (character) => ENTITIES[character]!);

export const dollars = (cents: unknown): string =>
  (Number(cents) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

export function page(title: string, ...parts: string[]): Answer {
  const html = `<header>
  <a class="logo" href="/">Tidewick</a>
  <nav><a href="/about">About us</a> <a href="/journal">Journal</a> <a href="/orders">My orders</a></nav>
</header>
<main>
  <h1>${escape(title)}</h1>
  ${parts.join("\n  ")}
</main>
<footer>Tidewick Furniture. Made slowly. <a href="/login">Sign in</a></footer>`;
  return { status: 200, title, html };
}

export const redirect = (location: string): Answer => ({
  status: 303,
  title: "Redirecting",
  html: "",
  location,
});

export const refuse = (reason: string, status = 400): Answer => ({
  ...page("Sorry", `<p>${escape(reason)}</p>`),
  status,
});

export const searchBox = (words = ""): string =>
  `<form action="/search" method="get" class="search">
    <input name="q" aria-label="Search" placeholder="Search for furniture" value="${escape(words)}">
    <button>Search</button>
  </form>`;

export function productList(products: Row[]): string {
  if (products.length === 0) return "<p>We don't make that. Yet.</p>";
  const cards = products.map(
    ({ id, name, price, about }) => `<li>
      <h2><a href="/product?id=${escape(id)}">${escape(name)}</a></h2>
      <p>${escape(about)}</p>
      <b>${dollars(price)}</b>
    </li>`,
  );
  return `<ul class="products">\n    ${cards.join("\n    ")}\n  </ul>`;
}

export function orderDetails(order: Row): string {
  const lines = [
    ["For", order.customer],
    ["Deliver to", order.address],
    ["What", `${order.quantity} × ${order.product}`],
    ["Total", dollars(order.total)],
    ["Note", order.note || "None"],
  ];
  const rows = lines.map(([name, value]) => `<dt>${name}</dt><dd>${escape(value)}</dd>`);
  return `<dl>\n    ${rows.join("\n    ")}\n  </dl>`;
}
