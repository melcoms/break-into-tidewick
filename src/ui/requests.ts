// The list of everything that the browser sent, each of which can be changed and sent again.
import { completeUrl, type Exchange, type Fields, type Visit } from "../shop/http.ts";
import { button, el } from "./dom.ts";

function field(name: string, value: string): { label: HTMLElement; input: HTMLInputElement } {
  const input = el("input");
  input.value = value;
  input.spellcheck = false;
  input.autocapitalize = "off";
  return { label: el("label", name, input), input };
}

function resendForm({ method, url, form = {} }: Visit, send: (visit: Visit) => void): HTMLElement {
  const address = field("Address", url);
  const fields = Object.entries(form).map(([name, value]) => ({ name, ...field(name, value) }));
  const node = el(
    "form.resend",
    address.label,
    ...fields.map(({ label }) => label),
    el("button.next", "Send"),
  );
  node.addEventListener("submit", (event) => {
    event.preventDefault();
    const changed: Fields = Object.fromEntries(
      fields.map(({ name, input }) => [name, input.value]),
    );
    const visit: Visit = { method, url: completeUrl(address.input.value) };
    send(method === "POST" ? { ...visit, form: changed } : visit);
  });
  return node;
}

/** An address without its percent signs, where that's possible. */
function readable(address: string): string {
  try {
    return decodeURIComponent(address.replaceAll("+", " "));
  } catch {
    return address;
  }
}

function describe({ visit, answer }: Exchange, send: (visit: Visit) => void): HTMLElement {
  const { pathname, search } = new URL(visit.url);
  const sent = Object.entries(visit.form ?? {}).flatMap(([name, value]) => [
    el("dt", name),
    el("dd", value || "(empty)"),
  ]);
  const change = button("quiet", "Change and resend", () =>
    change.replaceWith(resendForm(visit, send)),
  );
  return el(
    "details",
    el(
      "summary",
      el("b", visit.method),
      el("span", readable(pathname + search)),
      el("i", String(answer.status)),
    ),
    sent.length > 0 && el("dl", ...sent),
    answer.location !== undefined && el("p.note", `Sent on to ${answer.location}`),
    change,
  );
}

/** Newest first. */
export const requestList = (exchanges: Exchange[], send: (visit: Visit) => void): HTMLElement =>
  el(
    "div.requests",
    el("p.note", "Everything your browser sent, newest first."),
    ...exchanges.map((exchange) => describe(exchange, send)).reverse(),
  );
