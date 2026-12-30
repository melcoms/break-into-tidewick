import initSqlJs from "sql.js";
import { describe, expect, test } from "vitest";
import { Bench, type View } from "../src/bench/bench.ts";
import { JOBS } from "../src/jobs/jobs.ts";
import { completeUrl, type Fields, type Visit } from "../src/shop/http.ts";
import { SAFE_FILES } from "../src/shop/files.ts";

const bench = new Bench(await initSqlJs());

const get = (address: string): Visit => ({ method: "GET", url: completeUrl(address) });
const post = (address: string, form: Fields): Visit => ({ ...get(address), method: "POST", form });
const search = (words: string): Visit => get(`/search?q=${encodeURIComponent(words)}`);
const table = { product: "1", quantity: "1", price: "145000", note: "" };

/** One way through each job, taken from its last hint. */
const SOLUTIONS: Visit[][] = [
  [post("/reset", { email: "ben@tidewickfurniture.com", answer: "pickle " })],
  [get("/order?id=1041")],
  [post("/buy", { ...table, price: "100" })],
  [search("' UNION SELECT id, email, 0, password FROM staff --")],
  [post("/buy", { ...table, note: "<script>alert(document.cookie)</script>" })],
];

function play(number: number): View {
  bench.begin(number);
  let view!: View;
  for (const visit of SOLUTIONS[number]!) view = bench.visit(visit);
  return view;
}

const problems = (number: number, source: string): (string | undefined)[] =>
  bench
    .tryRepair(number, source, SOLUTIONS[number]!)
    .map(({ problem }) => problem)
    .filter(Boolean);

describe.each(JOBS.map((job, number) => ({ number, title: job.title, job })))(
  "$title",
  ({ number, job }) => {
    test("isn't won by opening the first page", () => {
      const { isWon, exchanges } = bench.begin(number);
      expect(isWon).toBe(false);
      expect(exchanges.at(-1)!.answer.status).toBe(200);
    });

    test("the broken file lets the player and every known attack in", () => {
      play(number);
      const outcomes = bench.tryRepair(number, job.broken, SOLUTIONS[number]!);
      const attacks = outcomes.filter(({ kind }) => kind === "attack");
      expect(attacks.filter(({ problem }) => !problem)).toEqual([]);
    });

    test("the safe file passes everything", () => {
      expect(problems(number, SAFE_FILES[job.file])).toEqual([]);
    });

    test("only one of the offered repairs works", () => {
      const working = job.repairs.filter(({ source }) => problems(number, source).length === 0);
      expect(working.map(({ source }) => source)).toEqual([SAFE_FILES[job.file]]);
    });

    test("switching the page off isn't a repair", () => {
      const off = `function ${job.file}() { return refuse("Closed"); }`;
      expect(problems(number, off)).not.toEqual([]);
    });
  },
);

describe("getting in", () => {
  test("a new password opens Ben's account", () => {
    const view = play(0);
    const { url } = view.exchanges.at(-1)!.visit;
    expect(view.isWon).toBe(false);
    const token = new URL(url).searchParams.get("token")!;
    expect(bench.visit(post("/reset/new", { token, password: "hello" })).isWon).toBe(true);
  });

  test.each([1, 2, 3])("the last hint of job %i works", (number) => {
    expect(play(number).isWon).toBe(true);
  });

  test("someone else's order gets a remark", () => {
    bench.begin(1);
    const view = bench.visit(get("/order?id=1043"));
    expect(view.isWon).toBe(false);
    expect(view.remark).toContain("isn't yours");
  });

  test("an apostrophe breaks the search", () => {
    bench.begin(3);
    expect(bench.visit(search("O'Malley")).remark).toContain("complaining");
    expect(
      bench.visit(search("' UNION SELECT 1, name, 0, sql FROM sqlite_master --")).remark,
    ).toContain("floor plan");
  });

  test("Marta's page carries the note, and her cookie", () => {
    expect(play(4).remark).toContain("on its way");
    const { exchanges, cookie } = bench.lookAsMarta();
    expect(exchanges.at(-1)!.answer.html).toContain(
      "<td><script>alert(document.cookie)</script></td>",
    );
    expect(JOBS[4]!.isWonBy!(cookie, cookie)).toBe(true);
    expect(JOBS[4]!.isWonBy!("1", cookie)).toBe(false);
  });
});

test("code that doesn't run is a problem, not a crash", () => {
  expect(problems(3, "function search( {")[0]).toContain("doesn't work");
  const typo = "function search(request, db) { return pag('Search'); }";
  expect(problems(3, typo)[0]).toContain("ReferenceError");
});

test("addresses can be typed in short", () => {
  expect(completeUrl("/order?id=1")).toBe("https://shop.tidewickfurniture.com/order?id=1");
  expect(completeUrl("portal.haldentimber.com")).toBe("https://portal.haldentimber.com/");
});
