// The first page: the letter, and all jobs with their points.
import type { Progress } from "../game/progress.ts";
import { BEST_FOR_JOB, scoreOf, totalOf } from "../game/score.ts";
import { JOBS } from "../jobs/jobs.ts";
import { $, button, el } from "./dom.ts";
import { createLetter } from "./letter.ts";

export function showHome(progress: Progress, next: number, open: (number: number) => void): void {
  $("game").hidden = true;
  $("home").hidden = false;
  $("permission").replaceChildren(createLetter());

  const isOver = next === JOBS.length;
  const start = $("start");
  start.textContent = isOver ? "Read your report" : next > 0 ? "Carry on" : "Take the job";
  start.onclick = () => open(next);

  const items = JOBS.map(({ title }, number) => {
    const record = progress.records[number];
    const item = button("job", "", () => open(number));
    item.append(
      el("b", String(number + 1)),
      el("span", title),
      el("i", record?.isRepaired ? `${scoreOf(record)} / ${BEST_FOR_JOB}` : ""),
    );
    item.disabled = number > next;
    item.dataset.state = number < next ? "done" : number === next ? "next" : "locked";
    return el("li", item);
  });
  $("jobs").replaceChildren(...items);
  $("total").textContent =
    next > 0 ? `${totalOf(progress)} of ${JOBS.length * BEST_FOR_JOB} points so far.` : "";
}
