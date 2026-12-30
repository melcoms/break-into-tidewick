// Moves the player through the jobs: break in, repair, debrief, and the report at the end.
import type { BenchLine } from "./bench/remote-bench.ts";
import { type JobRecord, loadProgress, newRecord, saveProgress } from "./game/progress.ts";
import { JOBS } from "./jobs/jobs.ts";
import { showBreakIn } from "./ui/break-in.ts";
import { showDebrief } from "./ui/debrief.ts";
import { $ } from "./ui/dom.ts";
import { showHome } from "./ui/home.ts";
import { setUpLetter } from "./ui/letter.ts";
import { showRepair } from "./ui/repair.ts";
import { showReport } from "./ui/report.ts";

export function startGame(bench: BenchLine): void {
  const progress = loadProgress();
  const stage = $("stage");
  const save = () => saveProgress(progress);

  /** The first job that isn't finished, or the number of jobs once they all are. */
  const nextJob = (): number => {
    const next = JOBS.findIndex((_, number) => !progress.records[number]?.isRepaired);
    return next === -1 ? JOBS.length : next;
  };

  function openGame(where: string): void {
    $("home").hidden = true;
    $("game").hidden = false;
    $("where").textContent = where;
    scrollTo({ top: 0 });
  }

  function goHome(): void {
    showHome(progress, nextJob(), open);
    scrollTo({ top: 0 });
  }

  function open(number: number): void {
    if (number >= JOBS.length) return openReport();
    const record = (progress.records[number] ??= newRecord());
    if (record.isRepaired) debrief(number, record);
    else if (record.isIn) repair(number, record);
    else breakIn(number, record);
  }

  const place = (number: number, part: string) =>
    openGame(`Job ${number + 1} of ${JOBS.length} · ${part}`);

  function breakIn(number: number, record: JobRecord): void {
    place(number, "Break in");
    showBreakIn(stage, {
      bench,
      job: JOBS[number]!,
      number,
      record,
      save,
      onStray() {
        progress.hasStrayed = true;
        save();
      },
      onDone: () => repair(number, record),
    });
  }

  function repair(number: number, record: JobRecord): void {
    place(number, "Repair");
    showRepair(stage, {
      bench,
      job: JOBS[number]!,
      number,
      record,
      save,
      onDone: () => debrief(number, progress.records[number]!),
    });
  }

  function debrief(number: number, record: JobRecord): void {
    place(number, "What you found");
    const next = nextJob();
    showDebrief(stage, {
      job: JOBS[number]!,
      record,
      next: {
        label: next === JOBS.length ? "Write the report" : `On to job ${next + 1}`,
        go: () => open(next),
      },
      // Practice doesn't change the points, because this record isn't part of the progress.
      onReplay: () => breakIn(number, newRecord()),
    });
  }

  function openReport(): void {
    progress.finishedOn ??= Date.now();
    save();
    openGame("Report");
    showReport(stage, { progress, save });
  }

  setUpLetter();
  $("go-home").addEventListener("click", goHome);
  goHome();
}
