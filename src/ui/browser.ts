// The pretend browser: an address bar, the page, its source, and the requests it sent.
import type { View } from "../bench/bench.ts";
import { completeUrl, type Exchange, type Visit } from "../shop/http.ts";
import { button, el } from "./dom.ts";
import { requestList } from "./requests.ts";
import { createScreen } from "./screen.ts";

const TABS = ["Page", "Source", "Requests"] as const;
type Tab = (typeof TABS)[number];

interface Listeners {
  onVisit(visit: Visit): void;
  onAlert(message: string): void;
}

export class PretendBrowser {
  readonly element: HTMLElement;
  readonly #screen;
  readonly #address = el("input");
  readonly #panel = el("div.panel");
  readonly #owner = el("p.owner", "This is Marta's screen, not yours.");
  readonly #tabs: Record<Tab, HTMLButtonElement>;
  readonly #listeners: Listeners;
  readonly #back: HTMLButtonElement;
  #sent: Exchange[] = [];
  #past: string[] = [];
  #view?: View;

  constructor(listeners: Listeners) {
    this.#owner.hidden = true;
    this.#listeners = listeners;
    this.#screen = createScreen({
      onVisit: (visit) => this.#owner.hidden && listeners.onVisit(visit),
      onAlert: (message) => this.#showAlert(message),
    });
    this.#tabs = Object.fromEntries(
      TABS.map((tab) => [tab, button("tab", tab, () => this.#open(tab))]),
    ) as Record<Tab, HTMLButtonElement>;
    this.#back = button("tool", "←", () => this.#goBack());
    this.#back.setAttribute("aria-label", "Back");

    this.#address.setAttribute("aria-label", "Address");
    this.#address.spellcheck = false;
    this.#address.autocapitalize = "off";
    const bar = el("form.bar", this.#back, this.#address, el("button.tool", "Go"));
    bar.addEventListener("submit", (event) => {
      event.preventDefault();
      this.#goTo(this.#address.value);
    });

    this.element = el(
      "section.browser",
      bar,
      el("div.tabs", ...Object.values(this.#tabs)),
      this.#owner,
      el("div.window", this.#screen.element, this.#panel),
    );
    this.element.setAttribute("aria-label", "Browser");
  }

  show(view: View, isMarta = false): void {
    this.#view = view;
    const { visit, answer } = view.exchanges.at(-1)!;
    if (!isMarta) {
      this.#sent.push(...view.exchanges);
      if (visit.method === "GET" && this.#past.at(-1) !== visit.url) this.#past.push(visit.url);
    }
    this.#back.disabled = this.#past.length < 2;
    this.#owner.hidden = !isMarta;
    this.#address.value = visit.url;
    this.element.querySelector(".message-box")?.remove();
    this.#open("Page");
    this.#screen.show({ url: visit.url, html: answer.html, cookie: view.cookie });
  }

  #goTo(address: string): void {
    const current = this.#view?.exchanges.at(-1)?.visit.url;
    try {
      this.#listeners.onVisit({ method: "GET", url: completeUrl(address, current) });
    } catch {
      // It isn't an address, so the bar goes back to the last one that was.
      this.#address.value = current ?? "";
    }
  }

  #goBack(): void {
    this.#past.pop();
    const url = this.#past.at(-1);
    if (url) this.#listeners.onVisit({ method: "GET", url });
  }

  #open(tab: Tab): void {
    for (const name of TABS) this.#tabs[name].setAttribute("aria-pressed", String(name === tab));
    this.#screen.element.hidden = tab !== "Page";
    this.#panel.hidden = tab === "Page";
    if (tab === "Source") {
      this.#panel.replaceChildren(el("pre", this.#view?.exchanges.at(-1)?.answer.html));
    } else if (tab === "Requests") {
      this.#panel.replaceChildren(requestList(this.#sent, this.#listeners.onVisit));
    }
  }

  /** What `alert` does in the frame. */
  #showAlert(message: string): void {
    this.element.querySelector(".message-box")?.remove();
    const box = el(
      "div.message-box",
      el("p", message),
      button("next", "OK", () => box.remove()),
    );
    box.setAttribute("role", "alert");
    this.element.append(box);
    this.#listeners.onAlert(message);
  }
}
