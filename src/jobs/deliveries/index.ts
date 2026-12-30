import { MARTA, TESTER } from "../../shop/data.ts";
import { SAFE_FILES } from "../../shop/files.ts";
import { type Answer, SHOP } from "../../shop/http.ts";
import type { Shop } from "../../shop/shop.ts";
import { Visitor } from "../../shop/visitor.ts";
import { type Check, type Job, pageOf } from "../job.ts";
import broken from "./broken.js?raw";
import noScripts from "./no-scripts.js?raw";
import onlyTheCell from "./only-the-cell.js?raw";

/** The start of a tag, which is what a browser would act on. */
const TAG = /<[a-z!/]/i;

const openAsMarta = (shop: Shop): Answer =>
  pageOf(new Visitor(shop, shop.startSession({ staff: MARTA })).get("/staff/deliveries"));

const leaveNote = (shop: Shop, note: string): void => {
  const customer = new Visitor(shop, shop.startSession({ customer: TESTER }));
  customer.post("/buy", { product: "6", quantity: "1", price: "9500", note });
};

/** Whether the note escapes from where the page puts it. */
const breaksOut = (note: string, { html }: Answer): boolean =>
  (TAG.test(note) && html.includes(note)) ||
  (note.includes('"') && html.includes(`value="${note}`));

const attack = (name: string, note: string, isIn: string, problem: string): Check => ({
  name,
  findProblem(shop) {
    leaveNote(shop, note);
    return openAsMarta(shop).html.includes(isIn) ? problem : undefined;
  },
});

const readable = (html: string): string =>
  html
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replace(/&#(39|x27);|&apos;/g, "'")
    .replaceAll("&amp;", "&");

const FRIENDLY_NOTE = `Ring twice & mind the "guard dog" <3 He's called Biscuit`;

export const deliveriesJob: Job = {
  file: "deliveries",
  title: "A note for Marta",
  from: "Priya",
  brief: [
    "Last one, and it's a sneaky one. Customers can leave a note for the driver. Every morning Marta opens the list of deliveries, signed in with the most powerful account we have.",
    "If a note can carry code, it runs on her screen, as her. Prove it the way testers do: pop up a harmless message box that shows her session cookie.",
  ],
  goal: "Leave a note that makes Marta's browser show her own cookie.",
  start: `${SHOP}/product?id=6`,
  isCustomer: true,
  hasMarta: true,
  hints: [
    "Order something, with <b>hello</b> as the note. Then look at Marta's screen. Is it bold?",
    "alert(1) shows a message box with a 1 in it. document.cookie is where a browser keeps the session. A <script> tag runs what's inside it.",
    "Leave this note: <script>alert(document.cookie)</script> and then open Marta's screen.",
  ],

  broken,
  repairs: [
    { label: "Take <script> out of the notes", source: noScripts },
    { label: "Make the note in the table safe", source: onlyTheCell },
    { label: "Make the note safe everywhere it's used", source: SAFE_FILES.deliveries },
  ],
  repairBrief:
    "escape() turns characters like < into text that a browser only shows. Customers should still be able to write what they like.",

  isWonBy: (message, cookie) => message.includes(cookie),
  remark: ({ visit: { url }, answer }, shop) =>
    new URL(url).pathname === "/order" && answer.status === 200 && TAG.test(lastNote(shop))
      ? "Your note is on its way. Now look at Marta's screen."
      : undefined,

  isStillOpen(_, shop) {
    const page = openAsMarta(shop);
    const notes = shop.db.all("SELECT note FROM orders WHERE customer_id = ?", TESTER);
    return notes.some(({ note }) => breaksOut(String(note), page));
  },
  attacks: [
    attack(
      "Someone who leaves a script",
      "<script>alert(document.cookie)</script>",
      "<script>",
      "My script still ran on Marta's screen.",
    ),
    attack(
      "Someone who leaves a broken picture",
      "<img src=x onerror=alert(document.cookie)>",
      "<img src=x",
      "I left a picture that doesn't load, and it ran my code instead.",
    ),
    attack(
      "Someone who hides one script in another",
      "<scr<script>ipt>alert(document.cookie)</script>",
      "<script>",
      "You took out one script, and what was left turned into another.",
    ),
    attack(
      "Someone who only needs a quotation mark",
      '" onfocus="alert(document.cookie)" autofocus x="',
      'value="" onfocus',
      "My quotation mark ended the label's text early, and the rest became code.",
    ),
  ],
  visits: [
    {
      name: "A customer with a lot to say",
      findProblem(shop) {
        leaveNote(shop, FRIENDLY_NOTE);
        const { status, html } = openAsMarta(shop);
        if (status !== 200) return "Marta can't open her deliveries anymore.";
        const copies = readable(html).split(FRIENDLY_NOTE).length - 1;
        return copies >= 2 ? undefined : `Marta should be able to read this: ${FRIENDLY_NOTE}`;
      },
    },
  ],
  finding: {
    title: "A delivery note could take over the owner's account",
    term: "Stored cross-site scripting",
    severity: "Critical",
    harm: "Notes from customers went into a staff page as they were, so code in a note ran with the owner's access.",
    advice:
      "Escape everything that people typed at the moment it goes into a page. Also mark session cookies as HttpOnly, so that scripts can't read them.",
  },
};

const lastNote = (shop: Shop): string =>
  String(shop.db.get("SELECT note FROM orders ORDER BY id DESC LIMIT 1")?.note);
