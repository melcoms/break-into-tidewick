// The end of a job: what it was, and why it matters.
import type { JobRecord } from "../game/progress.ts";
import { BEST_FOR_JOB, scoreOf } from "../game/score.ts";
import type { Job } from "../jobs/job.ts";
import { button, el } from "./dom.ts";

export interface Debrief {
  job: Job;
  record: JobRecord;
  next: { label: string; go(): void };
  onReplay(): void;
}

export function showDebrief(stage: HTMLElement, { job, record, next, onReplay }: Debrief): void {
  const { title, term, severity, harm, advice } = job.finding;
  stage.replaceChildren(
    el(
      "section.debrief",
      el("p.from", `${scoreOf(record)} of ${BEST_FOR_JOB} points`),
      el("h2", title),
      el(
        "p",
        "Testers call it ",
        el("b", term.toLowerCase().replace("sql", "SQL")),
        `. It's ${severity.toLowerCase()}.`,
      ),
      el("h3", "What could go wrong"),
      el("p", harm),
      el("h3", "How to prevent it"),
      el("p", advice),
      el(
        "div.actions",
        button("next", next.label, next.go),
        button("quiet", "Do this job again", onReplay),
      ),
    ),
  );
}
