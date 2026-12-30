// What a job is made of.
import type { FileName } from "../shop/files.ts";
import type { Exchange } from "../shop/http.ts";
import type { Shop } from "../shop/shop.ts";

/** One way to change the file, for players who'd rather not type code. */
export interface Repair {
  label: string;
  source: string;
}

export interface Check {
  name: string;
  /** Tries something in the shop, and says what's wrong if it didn't go as it should. */
  findProblem(shop: Shop): string | undefined;
}

export interface Finding {
  title: string;
  /** What testers call it. */
  term: string;
  severity: "High" | "Critical";
  harm: string;
  advice: string;
}

export interface Job {
  /** The file with the hole in it. */
  file: FileName;
  title: string;
  from: "Priya" | "Marta";
  brief: string[];
  goal: string;
  /** Where the browser opens. */
  start: string;
  /** Whether the player is signed in as the test customer. */
  isCustomer: boolean;
  /** Whether what Marta sees on her own screen is part of the job. */
  hasMarta?: boolean;
  hints: [string, string, string];

  broken: string;
  repairs: Repair[];
  /** What to keep in mind while repairing. */
  repairBrief: string;

  /** Whether this page shows that the player got in. */
  isWon?(exchange: Exchange, shop: Shop): boolean;
  /** The same, for a message box that popped up on somebody's screen. */
  isWonBy?(message: string, cookie: string): boolean;
  /** A remark on something that comes close. */
  remark?(exchange: Exchange, shop: Shop): string | undefined;

  /** Whether an attack still works in a repaired shop. */
  isStillOpen(exchange: Exchange, shop: Shop): boolean;
  /** Other ways in, which a good repair closes too. */
  attacks: Check[];
  /** Ordinary use, which has to keep working. */
  visits: Check[];
  finding: Finding;
}

export const pageOf = (exchanges: Exchange[]) => exchanges.at(-1)!.answer;
