// The second half of a job: closing the hole, without locking out the customers.
import type { Outcome } from "../bench/bench.ts";
import { type BenchLine, StuckError } from "../bench/remote-bench.ts";
import type { JobRecord } from "../game/progress.ts";
import type { Job } from "../jobs/job.ts";
import { button, el } from "./dom.ts";
import { createEditor } from "./editor.ts";
import { highlight } from "./highlight.ts";

export interface RepairWork {
  bench: BenchLine;
  job: Job;
  number: number;
  record: JobRecord;
  save(): void;
  onDone(): void;
}

const TOOLS: [name: string, about: string][] = [
  ["request.query, request.form", "What the visitor sent, in the address or in a form"],
  ["signedIn(request)", "The customer who's asking, or nothing"],
  ["db.get(question, ...values)", "The first row that fits. Each ? stands for a value"],
  ["db.all(question, ...values)", "Every row that fits"],
  ["mail(to, subject, text)", "Sends an email"],
  ["escape(text)", "Makes a text safe to put in a page"],
  ["page(title, ...parts)", "Builds a page"],
  ["refuse(reason)", "Says no, politely"],
];

const STUCK: Outcome = {
  name: "Everybody",
  kind: "visit",
  problem: "The page never finishes loading. Is there a loop that doesn't end?",
};

function describe({ name, kind, problem }: Outcome): HTMLElement {
  const fine = kind === "attack" ? "Didn't get in." : "Everything works.";
  const item = el("li", el("b", name), el("span", problem ?? fine));
  item.dataset.state = problem ? "bad" : "good";
  return item;
}

export function showRepair(stage: HTMLElement, work: RepairWork): void {
  const { bench, job, number, record, save, onDone } = work;
  const editor = createEditor(`${job.file}.js`, job.broken);
  const results = el("section.results");
  results.setAttribute("aria-live", "polite");
  const choices = el("div.repairs");
  let isTesting = false;

  async function test(source: string): Promise<void> {
    if (isTesting) return;
    isTesting = true;
    results.replaceChildren(el("p.note", "Letting everybody try…"));
    try {
      showOutcomes(await bench.tryRepair(number, source, record.visits));
    } catch (error) {
      if (error instanceof StuckError) showOutcomes([STUCK]);
      else results.replaceChildren(el("p.remark", "The test didn't run. Reload the page."));
    }
    isTesting = false;
  }

  function showOutcomes(outcomes: Outcome[]): void {
    const isRepaired = outcomes.every(({ problem }) => !problem);
    if (isRepaired) record.isRepaired = true;
    else if (!record.isRepaired) record.misses++;
    save();
    results.replaceChildren(
      el(isRepaired ? "p.win" : "p.remark", isRepaired ? "It holds!" : "Not quite."),
      el("ul", ...outcomes.map(describe)),
      isRepaired ? button("next", "See what you found", onDone) : "",
    );
    results.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const typing = el(
    "div.typing",
    editor.element,
    el(
      "div.actions",
      button("next", "Test the repair", () => void test(editor.value)),
      button("quiet", "Start over", () => (editor.value = job.broken)),
    ),
  );
  choices.append(
    ...job.repairs.map(({ label, source }) =>
      el(
        "details.repair",
        el("summary", label),
        el("pre", ...highlight(source)),
        button("next", "Test this one", () => void test(source)),
      ),
    ),
  );

  const swap = button("quiet", "", () => setTyping(typing.hidden === true));
  function setTyping(isTyping: boolean): void {
    typing.hidden = !isTyping;
    choices.hidden = isTyping;
    swap.textContent = isTyping ? "I'd rather pick a repair" : "I'd rather type it myself";
  }
  // Typing code with your thumbs is no fun.
  setTyping(!matchMedia("(pointer: coarse)").matches);

  stage.replaceChildren(
    el(
      "div.bench",
      el(
        "aside.desk",
        el(
          "section.brief",
          el("p.from", "Priya"),
          el("h2", "Now close it"),
          el("p", job.repairBrief),
          el(
            "p",
            "When you're done, your own attack goes first. Then some others, and a customer.",
          ),
        ),
        swap,
        el(
          "details.tools",
          el("summary", "What the shop's code can use"),
          el("dl", ...TOOLS.flatMap(([name, about]) => [el("dt", name), el("dd", about)])),
        ),
      ),
      el("div.workbench", typing, choices, results),
    ),
  );
}
