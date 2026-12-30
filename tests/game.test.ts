// @vitest-environment jsdom
// Plays the whole game through the page: every break-in, every repair, and the report.
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import initSqlJs from "sql.js";
import { beforeEach, expect, test, vi } from "vitest";
import { Bench } from "../src/bench/bench.ts";
import type { BenchLine } from "../src/bench/remote-bench.ts";
import { startGame } from "../src/game.ts";
import { JOBS } from "../src/jobs/jobs.ts";
import { SAFE_FILES } from "../src/shop/files.ts";

const bench = new Bench(await initSqlJs());
const nearbyBench: BenchLine = {
  begin: async (number) => bench.begin(number),
  visit: async (visit) => bench.visit(visit),
  lookAsMarta: async () => bench.lookAsMarta(),
  tryRepair: async (...values) => bench.tryRepair(...values),
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));
const text = () => document.querySelector("#stage")!.textContent!;

async function press(label: string): Promise<void> {
  const found = [...document.querySelectorAll("button")].filter(
    (button) => button.textContent === label && !button.closest("[hidden]"),
  );
  expect(found, `a button called ${label}`).not.toHaveLength(0);
  found[0]!.click();
  await settle();
}

async function fill(label: string, value: string): Promise<void> {
  const field = [...document.querySelectorAll("label")].find((node) => node.textContent === label);
  field!.querySelector("input")!.value = value;
}

/** What the frame would send. */
async function sendFromFrame(data: object): Promise<void> {
  const source = document.querySelector<HTMLIFrameElement>(".screen")!.contentWindow;
  dispatchEvent(new MessageEvent("message", { data, source }));
  await settle();
}

async function goTo(address: string): Promise<void> {
  document.querySelector<HTMLInputElement>(".bar input")!.value = address;
  await press("Go");
}

const submit = (address: string, form: object) =>
  sendFromFrame({ kind: "visit", method: "POST", address, form });

async function repair(number: number): Promise<void> {
  await press("Repair it");
  const area = document.querySelector("textarea")!;
  area.value = SAFE_FILES[JOBS[number]!.file];
  area.dispatchEvent(new Event("input"));
  await press("Test the repair");
  expect(text()).toContain("It holds!");
  await press("See what you found");
  expect(text()).toContain(JOBS[number]!.finding.title);
}

beforeEach(() => {
  localStorage.clear();
  const page = new JSDOM(readFileSync("index.html", "utf8")).window.document;
  document.body.innerHTML = page.body.innerHTML;
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  Element.prototype.scrollIntoView = () => {};
  startGame(nearbyBench);
});

test("the whole game, from the letter to the report", async () => {
  await press("Take the job");
  await submit("/reset", { email: "ben@tidewickfurniture.com", answer: "Pickle" });
  const token = document.querySelector<HTMLInputElement>(".bar input")!.value.split("token=")[1];
  await submit("/reset/new", { token, password: "hello" });
  expect(text()).toContain("You're in!");
  await repair(0);

  await press("On to job 2");
  await goTo("/order?id=1043");
  expect(text()).toContain("isn't yours");
  await goTo("/order?id=1041");
  await repair(1);

  await press("On to job 3");
  await submit("/buy", { product: "1", quantity: "1", price: "145000", note: "" });
  expect(text()).not.toContain("You're in!");
  await press("Requests");
  const bought = [...document.querySelectorAll("details")].find((node) =>
    node.querySelector("summary")!.textContent!.includes("/buy"),
  )!;
  bought.querySelector<HTMLButtonElement>("button")!.click();
  await fill("price", "100");
  await press("Send");
  await repair(2);

  await press("On to job 4");
  await press("Give me a hint");
  await goTo("/search?q=' UNION SELECT id, email, 0, password FROM staff --");
  await repair(3);

  await press("On to job 5");
  await submit("/buy", { product: "6", quantity: "1", note: "<script>alert(1)</script>" });
  await press("Look at Marta's screen");
  await sendFromFrame({ kind: "alert", message: "1" });
  expect(text()).toContain("ran on Marta's screen");
  await sendFromFrame({ kind: "alert", message: bench.lookAsMarta().cookie });
  expect(text()).not.toContain("You're in!");
  const look = vi.spyOn(bench, "lookAsMarta");
  await press("Look at Marta's screen");
  await sendFromFrame({ kind: "alert", message: look.mock.results[0]!.value.cookie });
  await repair(4);

  await press("Write the report");
  await fill("Your name", "Robin Vale");
  await press("Write the report");
  expect(text()).toContain("Robin Vale");
  expect(text()).toContain("98 / 100");
  expect(text()).toContain("stayed within the letter");
});

test("signing in at the supplier's costs points, and is only counted once", async () => {
  await press("Take the job");
  await goTo("portal.haldentimber.com");
  expect(text()).toContain("What did the letter say?");
  await submit("/", { name: "tidewick", password: "oak-again" });
  await submit("/", { name: "tidewick", password: "oak-again" });
  expect(text()).toContain("costs 10 points");
  expect(JSON.parse(localStorage.getItem("tidewick")!).hasStrayed).toBe(true);
});

test("a repair that doesn't hold is explained, and can be picked from a list", async () => {
  await press("Take the job");
  await submit("/reset", { email: "ben@tidewickfurniture.com", answer: "Pickle" });
  const token = document.querySelector<HTMLInputElement>(".bar input")!.value.split("token=")[1];
  await submit("/reset/new", { token, password: "hello" });
  await press("Repair it");
  await press("Test the repair");
  expect(text()).toContain("Your own attack still works.");
  await press("I'd rather pick a repair");
  document.querySelectorAll<HTMLButtonElement>(".repair button")[2]!.click();
  await settle();
  expect(text()).toContain("It holds!");
});

test("code in a page runs in the frame, and tells the game about it", async () => {
  const { window } = new JSDOM(readFileSync("public/frame.html", "utf8"), {
    runScripts: "dangerously",
  });
  const told: unknown[] = [];
  window.addEventListener("message", ({ data }) => told.push(data));
  const html = `<a href="/about">About</a><form action="/search"><input name="q" value="oak"><button>Go</button></form>
    <script>alert(document.cookie)</script>`;
  window.dispatchEvent(
    new window.MessageEvent("message", {
      source: window as unknown as Window,
      data: { html, cookie: "session=abc" },
    }),
  );
  window.document.querySelector("a")!.click();
  window.document.querySelector("button")!.click();
  await settle();
  expect(told).toContainEqual({ kind: "alert", message: "session=abc" });
  expect(told).toContainEqual({ kind: "visit", method: "GET", address: "/about" });
  expect(told).toContainEqual({
    kind: "visit",
    method: "GET",
    address: "/search",
    form: { q: "oak" },
  });
});
