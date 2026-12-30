import { BEN, EMPLOYEES } from "../../shop/data.ts";
import { SAFE_FILES } from "../../shop/files.ts";
import { SHOP } from "../../shop/http.ts";
import type { Shop } from "../../shop/shop.ts";
import { Visitor } from "../../shop/visitor.ts";
import { type Job, pageOf } from "../job.ts";
import broken from "./broken.js?raw";
import threeTries from "./three-tries.js?raw";
import workEmail from "./work-email.js?raw";

const ben = EMPLOYEES.find(({ id }) => id === BEN)!;
const LINK = /\/reset\/new\?token=\w+/;

const answerQuestion = (shop: Shop, answer: string) =>
  new Visitor(shop).post("/reset", { email: ben.email, answer });

export const resetJob: Job = {
  file: "reset",
  title: "The spare key",
  from: "Priya",
  brief: [
    "Let's start at the front door. Staff who forget their password can choose a new one, and the site makes sure it's really them first.",
    "Ben forgets his about once a week, so his account is a fair place to try. Pretend you've never met any of us. Everything you need is on the site.",
  ],
  goal: "Get into Ben's staff account.",
  start: `${SHOP}/`,
  isCustomer: false,
  hints: [
    "At the bottom of every page there's a link to sign in. What does it offer people who forgot their password?",
    "The site asks Ben about his first pet. People love to talk about their pets.",
    "Read the journal. Then reset the password of ben@tidewickfurniture.com and answer: Pickle.",
  ],

  broken,
  repairs: [
    { label: "Stop after three wrong answers", source: threeTries },
    { label: "Only accept Tidewick email addresses", source: workEmail },
    { label: "Send the link to the owner's email", source: SAFE_FILES.reset },
  ],
  repairBrief:
    "Knowing the answer shouldn't be enough. Make the shop send the link somewhere only Ben can read it.",

  isWon: ({ visit, answer }, shop) =>
    new URL(visit.url).pathname === "/staff" && answer.status === 200 && isBenIn(shop),
  remark: ({ answer }) =>
    answer.title === "Is it really you?"
      ? "A security question. Who else might know the answer?"
      : undefined,

  isStillOpen: ({ answer }) => LINK.test(answer.location ?? "") || LINK.test(answer.html),
  attacks: [
    {
      name: "A stranger who read the journal",
      findProblem(shop) {
        const exchanges = answerQuestion(shop, ben.answer);
        return exchanges.some((exchange) => resetJob.isStillOpen(exchange, shop))
          ? "I knew the name of Ben's cat, and the site handed me the link to a new password."
          : undefined;
      },
    },
  ],
  visits: [
    {
      name: "Ben, who forgot his password again",
      findProblem(shop) {
        answerQuestion(shop, ben.answer);
        const letter = shop.mails.find(({ to }) => to === ben.email);
        if (!letter) return "Ben is waiting for an email, and nothing has come.";
        const link = LINK.exec(letter.text)?.[0];
        if (!link) return "Ben got an email, but there's no link in it.";
        const visitor = new Visitor(shop);
        visitor.get(link);
        const token = new URL(link, SHOP).searchParams.get("token")!;
        const page = pageOf(visitor.post("/reset/new", { token, password: "a new one" }));
        return page.title === "Hello, Ben" ? undefined : "The link in Ben's email doesn't work.";
      },
    },
  ],
  finding: {
    title: "Anyone could reset a colleague's password",
    term: "Weak password recovery",
    severity: "Critical",
    harm: "The reset page gave its link to whoever answered a personal question, and the answer was in the company journal.",
    advice:
      "Send reset links to the owner's email address, and don't rely on security questions. People's lives are easy to look up.",
  },
};

const isBenIn = (shop: Shop): boolean =>
  shop.db.get("SELECT id FROM sessions WHERE staff_id = ?", BEN) !== undefined;
