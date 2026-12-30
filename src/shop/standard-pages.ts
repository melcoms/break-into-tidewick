// The parts of the shop that a player can visit, but doesn't have to repair.
import type { Row } from "./database.ts";
import { loginForm, newPasswordForm } from "./forms.ts";
import { dollars, escape, page, productList, redirect, refuse, searchBox } from "./html.ts";
import { type Answer, type PageRequest, SUPPLIER } from "./http.ts";
import { hash } from "./secrets.ts";
import type { Shop } from "./shop.ts";

const home = (_: PageRequest, { db }: Shop): Answer =>
  page("Made slowly, on purpose", searchBox(), productList(db.all("SELECT * FROM products")));

function product({ query }: PageRequest, { db }: Shop): Answer {
  const found = db.get("SELECT * FROM products WHERE id = ?", query.id);
  if (!found) return refuse("We don't make that.", 404);
  const { id, name, price, about } = found;
  return page(
    String(name),
    `<p>${escape(about)}</p>`,
    `<p><b>${dollars(price)}</b></p>`,
    `<form action="/buy" method="post">
    <input type="hidden" name="product" value="${id}">
    <input type="hidden" name="price" value="${price}">
    <label>How many <input name="quantity" type="number" min="1" value="1"></label>
    <label>Note for the driver <input name="note" maxlength="200"></label>
    <button>Order</button>
  </form>`,
  );
}

function orders(request: PageRequest, shop: Shop): Answer {
  const customer = shop.customerOf(request);
  if (!customer) return redirect("/login");
  const found = shop.db.all(
    "SELECT * FROM order_details WHERE customer_id = ? ORDER BY id DESC",
    customer.id,
  );
  const line = ({ id, product, total }: Row) =>
    `<li><a href="/order?id=${id}">Order ${id}</a>: ${escape(product)}, ${dollars(total)}</li>`;
  return page(
    "My orders",
    `<p>Signed in as ${escape(customer.name)}.</p>`,
    `<ul>\n    ${found.map(line).join("\n    ")}\n  </ul>`,
  );
}

const about = (_: PageRequest, { db }: Shop): Answer =>
  page(
    "About us",
    "<p>Three people, one workshop and far too much sawdust.</p>",
    `<ul>
    ${db
      .all("SELECT name, email, job FROM staff")
      .map(({ name, email, job }) => `<li><b>${name}</b>, ${job}. ${email}</li>`)
      .join("\n    ")}
  </ul>`,
    `<p>Our wood comes from <a href="${SUPPLIER}/">Halden Timber</a>.</p>`,
  );

const journal = (): Answer =>
  page(
    "The workshop journal",
    `<article>
    <h2>A new pair of paws</h2>
    <p>The workshop has a cat. Ben found her asleep in a drawer, which says something about how
    long that drawer took to finish. She's called Pickle the Second, after the cat Ben grew up
    with. The first Pickle, he says, was a better judge of dovetails.</p>
  </article>`,
    `<article>
    <h2>The sofa that went up a lighthouse</h2>
    <p>Our Marlow sofa has gone to its strangest address yet. It took four people, two ropes and
    one apology to a seagull.</p>
  </article>`,
    `<article>
    <h2>Why we oil and don't varnish</h2>
    <p>Oil sinks in and varnish sits on top. In ten years you can sand out a scratch in an oiled
    table on a Sunday afternoon.</p>
  </article>`,
  );

function login({ form }: PageRequest, shop: Shop): Answer {
  const { email, password } = form;
  if (!email || !password) return loginForm();
  const find = (table: "customers" | "staff") =>
    shop.db.get(
      `SELECT id FROM ${table} WHERE email = ? AND password = ?`,
      ...[email, hash(password)],
    );
  const customer = find("customers");
  if (customer) return signIn(shop, { customer: Number(customer.id) }, "/orders");
  const employee = find("staff");
  if (employee) return signIn(shop, { staff: Number(employee.id) }, "/staff");
  return loginForm("That email and password don't go together.");
}

const signIn = (shop: Shop, who: Parameters<Shop["startSession"]>[0], next: string): Answer => ({
  ...redirect(next),
  setCookie: { name: "session", value: shop.startSession(who) },
});

function chooseNewPassword({ query, form }: PageRequest, shop: Shop): Answer {
  const token = form.token ?? query.token;
  const link = shop.db.get("SELECT staff_id FROM reset_links WHERE token = ?", token);
  if (!token || !link) return refuse("This link has expired.", 404);
  if (!form.password) return newPasswordForm(token);
  shop.db.run("UPDATE staff SET password = ? WHERE id = ?", hash(form.password), link.staff_id);
  shop.db.run("DELETE FROM reset_links WHERE token = ?", token);
  return signIn(shop, { staff: Number(link.staff_id) }, "/staff");
}

function staff(request: PageRequest, shop: Shop): Answer {
  const employee = shop.employeeOf(request);
  if (!employee) return redirect("/login");
  return page(
    `Hello, ${String(employee.name).split(" ")[0]}`,
    `<ul>
    <li><a href="/staff/deliveries">Today's deliveries</a></li>
    <li><a href="${SUPPLIER}/">Order timber from Halden</a> (sign in as tidewick, password
    oak-again)</li>
  </ul>`,
  );
}

export const STANDARD_PAGES: Record<string, (request: PageRequest, shop: Shop) => Answer> = {
  "/": home,
  "/about": about,
  "/journal": journal,
  "/login": login,
  "/orders": orders,
  "/product": product,
  "/reset/new": chooseNewPassword,
  "/staff": staff,
};
