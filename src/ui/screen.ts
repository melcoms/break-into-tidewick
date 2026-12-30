// The part of the pretend browser that shows a page. The page lives in a frame that can't touch the
// game. See public/frame.html for the other side.
import { completeUrl, type Fields, type Visit } from "../shop/http.ts";
import { el } from "./dom.ts";

type FromFrame =
  | { kind: "ready" }
  | { kind: "alert"; message: string }
  | { kind: "visit"; method: Visit["method"]; address: string; form?: Fields };

export interface Page {
  url: string;
  html: string;
  cookie: string;
}

interface Listeners {
  onVisit(visit: Visit): void;
  onAlert(message: string): void;
}

function toVisit({ method, address, form }: FromFrame & { kind: "visit" }, from: string): Visit {
  const url = new URL(completeUrl(address, from));
  if (method === "POST") return { method, url: url.href, form: form ?? {} };
  if (form) url.search = new URLSearchParams(form).toString();
  return { method, url: url.href };
}

export function createScreen({ onVisit, onAlert }: Listeners) {
  const frame = el("iframe.screen");
  frame.title = "The page";
  frame.setAttribute("sandbox", "allow-scripts allow-forms");
  let page: Page | undefined;

  const listen = ({ source, data }: MessageEvent<FromFrame>) => {
    if (!frame.isConnected) return removeEventListener("message", listen);
    if (source !== frame.contentWindow || !page) return;
    if (data.kind === "ready") {
      frame.contentWindow!.postMessage({ html: page.html, cookie: page.cookie }, "*");
    } else if (data.kind === "alert") onAlert(data.message);
    else if (data.kind === "visit") onVisit(toVisit(data, page.url));
  };

  return {
    element: frame,
    /** Every page starts in a fresh frame, so that nothing of the last one is left. */
    show(next: Page): void {
      page = next;
      removeEventListener("message", listen);
      addEventListener("message", listen);
      frame.src = "/frame";
    },
  };
}
