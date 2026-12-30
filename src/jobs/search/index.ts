import { SAFE_FILES } from "../../shop/files.ts";
import { type Answer, SHOP } from "../../shop/http.ts";
import type { Shop } from "../../shop/shop.ts";
import { Visitor } from "../../shop/visitor.ts";
import { type Check, type Job, pageOf } from "../job.ts";
import blockedWords from "./blocked-words.js?raw";
import broken from "./broken.js?raw";
import noQuotes from "./no-quotes.js?raw";

const search = (shop: Shop, words: string): Answer =>
  pageOf(new Visitor(shop).get(`/search?q=${encodeURIComponent(words)}`));

const showsPasswords = ({ html }: Answer, shop: Shop): boolean =>
  shop.db.all("SELECT password FROM staff").some(({ password }) => html.includes(String(password)));

const attack = (name: string, words: string): Check => ({
  name,
  findProblem: (shop) =>
    showsPasswords(search(shop, words), shop)
      ? `I searched for ${words} and got the staff's passwords.`
      : undefined,
});

const visit = (name: string, words: string, expected: string): Check => ({
  name,
  findProblem(shop) {
    const { status, html } = search(shop, words);
    if (status === 500) return `Searching for “${words}” breaks the page.`;
    return html.includes(expected) ? undefined : `Searching for “${words}” no longer finds it.`;
  },
});

export const searchJob: Job = {
  file: "search",
  title: "The search box",
  from: "Priya",
  brief: [
    "This one keeps me up at night. A customer called O'Malley told us that searching for their own chair breaks the site.",
    "I think the search box is talking to our database a little too directly. The staff's passwords are in there too. They're scrambled, but nobody should be able to see them.",
  ],
  goal: "Make the search results show the staff's scrambled passwords.",
  start: `${SHOP}/search?q=oak`,
  isCustomer: false,
  hints: [
    "Search for O'Malley. The apostrophe ends the database's text too early, so whatever comes after it is read as part of the question.",
    "UNION SELECT adds a second question to the first. It has to ask for as many columns as the first one, which is four here. -- makes the database ignore the rest. The table sqlite_master lists all the others.",
    "Search for: ' UNION SELECT id, email, 0, password FROM staff --",
  ],

  broken,
  repairs: [
    { label: "Take the apostrophes out", source: noQuotes },
    { label: "Block words like UNION and SELECT", source: blockedWords },
    { label: "Pass the words separately from the question", source: SAFE_FILES.search },
  ],
  repairBrief:
    "Put a ? in the question where the words go, and pass the words to db.all after it. In SQLite, || glues texts together: '%' || ? || '%'",

  isWon: ({ answer }, shop) => showsPasswords(answer, shop),
  remark({ visit: { url }, answer }) {
    if (new URL(url).pathname !== "/search") return undefined;
    if (answer.html.includes("CREATE TABLE")) {
      return "That's the floor plan of the whole database. Which table do you need?";
    }
    return answer.status === 500
      ? "The database is complaining about what you typed. That means it's reading it as code."
      : undefined;
  },

  isStillOpen: ({ answer }, shop) => showsPasswords(answer, shop),
  attacks: [
    attack(
      "Someone who asks a second question",
      "' UNION SELECT 1, email, 0, password FROM staff --",
    ),
    attack("Someone who types it strangely", "' uNiOn/**/sElEcT 1, password, 0, 0 FROM staff --"),
  ],
  visits: [
    visit("A customer looking for oak", "oak", "Halden oak dining table"),
    visit("O'Malley, looking for their chair", "O'Malley", "O&#39;Malley rocking chair"),
  ],
  finding: {
    title: "The search box gave access to the whole database",
    term: "SQL injection",
    severity: "Critical",
    harm: "Text from the search box became part of the database query. Anyone could read every table, including customers and staff passwords.",
    advice:
      "Never build a query out of someone's text. Pass values separately, with a placeholder for each, so that the database can't mistake them for code.",
  },
};
