// The end of the game: a report like the one a real tester hands over, to print, save or share.
import type { JobRecord, Progress } from "../game/progress.ts";
import { BEST_FOR_JOB, totalOf } from "../game/score.ts";
import type { Job } from "../jobs/job.ts";
import { JOBS } from "../jobs/jobs.ts";
import { SHOP } from "../shop/http.ts";
import { button, el } from "./dom.ts";
import { shareText } from "./share.ts";

const LINK = "https://tidewick.melcom.dev/";
const LONGEST_NAME = 60;
const BEST = JOBS.length * BEST_FOR_JOB;

export interface Report {
  progress: Progress;
  save(): void;
}

const count = (number: number, one: string, many: string): string =>
  number === 0 ? `no ${many}` : `${number} ${number === 1 ? one : many}`;

function describeWork({ hints, misses }: JobRecord): string {
  const repair = misses === 0 ? "The first repair held." : `The repair held at try ${misses + 1}.`;
  return `Found with ${count(hints, "hint", "hints")}. ${repair}`;
}

function describeFinding({ finding }: Job, number: number, record: JobRecord): HTMLElement {
  const severity = el("span.severity", finding.severity);
  severity.dataset.severity = finding.severity;
  return el(
    "li",
    el("h3", `${number + 1}. ${finding.title}`),
    el("p.kind", severity, finding.term),
    el("p", finding.harm),
    el("p", el("b", "Advice: "), finding.advice),
    el("p.note", describeWork(record)),
  );
}

function createPaper({ records, hasStrayed, name, finishedOn }: Progress): HTMLElement {
  const total = totalOf({ records, hasStrayed, name });
  const facts: [string, string][] = [
    ["Tested by", name],
    ["For", "Marta Osei, Tidewick Furniture"],
    ["What", new URL(SHOP).host],
    [
      "Finished",
      new Date(finishedOn ?? Date.now()).toLocaleDateString("en-US", { dateStyle: "long" }),
    ],
    ["Score", `${total} / ${BEST}`],
  ];
  const conduct = hasStrayed
    ? "The tester also tried to sign in to a supplier's website, which the letter of permission didn't cover. We've had a word."
    : "The tester stayed within the letter of permission the whole time.";
  return el(
    "article.paper",
    el("h2", "Security test report"),
    el("dl", ...facts.flatMap(([term, value]) => [el("dt", term), el("dd", value)])),
    el(
      "p",
      `The new shop had ${JOBS.length} serious holes. All of them have been repaired, and tested again. ${conduct}`,
    ),
    el("ol", ...JOBS.map((job, number) => describeFinding(job, number, records[number]!))),
    el("p.signed", "Marta Osei"),
    el("p.note", `Tidewick and its people are made up. The holes aren't. ${new URL(LINK).host}`),
  );
}

function showPaper(stage: HTMLElement, report: Report): void {
  const total = totalOf(report.progress);
  const text = `I broke into a furniture shop, with permission, and then repaired it. ${total} / ${BEST}\n${LINK}`;
  const share = button("quiet", "Share", () => shareText(share, text));
  stage.replaceChildren(
    el(
      "section.report",
      el(
        "div.actions",
        button("next", "Print or save as PDF", () => print()),
        share,
        button("quiet", "Change the name", () => askForName(stage, report)),
      ),
      createPaper(report.progress),
    ),
  );
}

function askForName(stage: HTMLElement, report: Report): void {
  const input = el("input");
  input.maxLength = LONGEST_NAME;
  input.required = true;
  input.autocomplete = "name";
  input.value = report.progress.name;
  const form = el(
    "form.debrief",
    el("p.from", "Marta"),
    el("h2", "The shop opens tomorrow"),
    el(
      "p",
      "All five holes are closed, and O'Malley has found their chair. Put your name on the report, and I'll sign it.",
    ),
    el("label", "Your name", input),
    el("button.next", "Write the report"),
    el("p.note", "Your name stays in this browser."),
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    report.progress.name = name;
    report.save();
    showPaper(stage, report);
  });
  stage.replaceChildren(form);
}

export function showReport(stage: HTMLElement, report: Report): void {
  if (report.progress.name) showPaper(stage, report);
  else askForName(stage, report);
}
