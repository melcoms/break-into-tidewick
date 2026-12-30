// The first half of a job: finding the way in.
import type { View } from "../bench/bench.ts";
import { type BenchLine, StuckError } from "../bench/remote-bench.ts";
import type { JobRecord } from "../game/progress.ts";
import { isOutside, isTrespassing } from "../game/scope.ts";
import { STRAYED } from "../game/score.ts";
import type { Job } from "../jobs/job.ts";
import type { Visit } from "../shop/http.ts";
import { PretendBrowser } from "./browser.ts";
import { button, el } from "./dom.ts";

export interface BreakIn {
  bench: BenchLine;
  job: Job;
  number: number;
  record: JobRecord;
  save(): void;
  /** Called when the player tries to get into somebody else's website. */
  onStray(): void;
  onDone(): void;
}

const RAN_AS_MARTA = "Your code ran on Marta's screen. Now make it show what's in document.cookie.";
const RAN_AS_YOU = "That ran on your own screen. The point is to make it run on Marta's.";

export function showBreakIn(stage: HTMLElement, breakIn: BreakIn): void {
  const { bench, job, number, record, save, onStray, onDone } = breakIn;
  const status = el("div.status");
  status.setAttribute("aria-live", "polite");
  const hints = el("ol.hints");
  let martasCookie: string | undefined;

  const say = (text = "") => status.replaceChildren(text && el("p.remark", text));

  function win(): void {
    record.isIn = true;
    save();
    status.replaceChildren(
      el("p.win", "You're in!"),
      el("p", "Have a look around if you like. Then help us close it."),
      button("next", "Repair it", onDone),
    );
    status.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const browser = new PretendBrowser({
    onVisit: (visit) => void go(visit),
    onAlert(message) {
      if (record.isIn) return;
      if (martasCookie === undefined) return say(RAN_AS_YOU);
      if (job.isWonBy?.(message, martasCookie)) win();
      else say(RAN_AS_MARTA);
    },
  });

  function react({ exchanges, isWon, remark }: View): void {
    if (isTrespassing(exchanges)) {
      onStray();
      say(
        `That's Halden Timber's website, and Marta's letter doesn't cover it. Finding a password isn't the same as having permission. This goes in your report, and costs ${STRAYED} points.`,
      );
    } else if (record.isIn) return;
    else if (isWon) win();
    else if (isOutside(exchanges)) say("This isn't Tidewick's website. What did the letter say?");
    else say(remark);
  }

  /** Runs something in the shop. A shop that got stuck is replaced by a new one. */
  async function attempt(run: () => Promise<View>, isMarta = false): Promise<View | undefined> {
    try {
      const view = await run();
      browser.show(view, isMarta);
      return view;
    } catch (error) {
      if (!(error instanceof StuckError)) {
        say("The shop didn't open. Check your connection, and reload the page.");
        return undefined;
      }
      browser.show(await bench.begin(number));
      say("That kept the shop busy forever, so it was restarted.");
      return undefined;
    }
  }

  async function go(visit: Visit): Promise<void> {
    martasCookie = undefined;
    const view = await attempt(() => bench.visit(visit));
    if (!view) return;
    if (!record.isIn) {
      record.visits.push(visit);
      save();
    }
    react(view);
  }

  async function lookAsMarta(): Promise<void> {
    say();
    martasCookie = undefined;
    const view = await attempt(async () => {
      const seen = await bench.lookAsMarta();
      martasCookie = seen.cookie;
      return seen;
    }, true);
    if (view && record.isIn) win();
  }

  const askForHint = button("quiet", "", () => {
    record.hints++;
    save();
    showHints();
  });
  function showHints(): void {
    hints.replaceChildren(...job.hints.slice(0, record.hints).map((hint) => el("li", hint)));
    const left = job.hints.length - record.hints;
    askForHint.hidden = left === 0;
    askForHint.textContent = left === 1 ? "Just tell me" : "Give me a hint";
  }
  showHints();

  stage.replaceChildren(
    el(
      "div.bench",
      el(
        "aside.desk",
        el(
          "section.brief",
          el("p.from", job.from),
          el("h2", job.title),
          ...job.brief.map((text) => el("p", text)),
          el("p.goal", job.goal),
        ),
        job.hasMarta && button("next", "Look at Marta's screen", () => void lookAsMarta()),
        status,
        hints,
        askForHint,
      ),
      browser.element,
    ),
  );
  void attempt(() => bench.begin(number));
}
