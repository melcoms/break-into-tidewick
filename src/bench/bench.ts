// The tester's bench: a shop to break into, and a way to try out repairs.
import type { SqlJsStatic } from "sql.js";
import type { Check } from "../jobs/job.ts";
import { JOBS } from "../jobs/jobs.ts";
import { MARTA, TESTER } from "../shop/data.ts";
import { type Exchange, SHOP, type Visit } from "../shop/http.ts";
import { Shop } from "../shop/shop.ts";
import { Visitor } from "../shop/visitor.ts";

/** What there is to see after a visit. */
export interface View {
  exchanges: Exchange[];
  /** The cookies of whoever is looking, as a page's own code would see them. */
  cookie: string;
  isWon: boolean;
  remark?: string;
}

export interface Outcome {
  name: string;
  kind: "attack" | "visit";
  problem?: string;
}

const cookieOf = ({ cookies }: Visitor): string =>
  Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");

export class Bench {
  readonly #sql: SqlJsStatic;
  #job = JOBS[0]!;
  #shop?: Shop;
  #player?: Visitor;

  constructor(sql: SqlJsStatic) {
    this.#sql = sql;
  }

  /** Opens a fresh shop with the hole of this job in it. */
  begin(number: number): View {
    this.#job = JOBS[number]!;
    this.#shop?.close();
    this.#shop = new Shop(this.#sql, { [this.#job.file]: this.#job.broken });
    this.#player = this.#enter(this.#shop);
    return this.visit({ method: "GET", url: this.#job.start });
  }

  visit(visit: Visit): View {
    const shop = this.#shop!;
    const player = this.#player!;
    const exchanges = player.go(visit);
    return {
      exchanges,
      cookie: cookieOf(player),
      isWon: exchanges.some((exchange) => this.#job.isWon?.(exchange, shop)),
      remark: exchanges.map((exchange) => this.#job.remark?.(exchange, shop)).find(Boolean),
    };
  }

  /** What Marta sees when she opens her deliveries. */
  lookAsMarta(): View {
    const shop = this.#shop!;
    const marta = new Visitor(shop, shop.startSession({ staff: MARTA }));
    const exchanges = marta.get(`${SHOP}/staff/deliveries`);
    return { exchanges, cookie: cookieOf(marta), isWon: false };
  }

  /** Puts a repaired file in the shop, and lets everybody have a go at it. */
  tryRepair(number: number, source: string, visits: Visit[]): Outcome[] {
    const job = JOBS[number]!;
    const replay: Check = {
      name: "You, doing what you did before",
      findProblem: (shop) => {
        const player = this.#enter(shop, number);
        const isOpen = visits
          .flatMap((visit) => player.go(visit))
          .some((exchange) => job.isStillOpen(exchange, shop));
        return isOpen ? "Your own attack still works." : undefined;
      },
    };
    const run = (kind: Outcome["kind"], checks: Check[]): Outcome[] =>
      checks.map((check) => ({
        kind,
        name: check.name,
        problem: this.#inFreshShop({ [job.file]: source }, check),
      }));
    return [...run("attack", [replay, ...job.attacks]), ...run("visit", job.visits)];
  }

  #enter(shop: Shop, number = JOBS.indexOf(this.#job)): Visitor {
    const session = JOBS[number]!.isCustomer ? shop.startSession({ customer: TESTER }) : undefined;
    return new Visitor(shop, session);
  }

  #inFreshShop(files: ConstructorParameters<typeof Shop>[1], check: Check): string | undefined {
    let shop: Shop | undefined;
    try {
      shop = new Shop(this.#sql, files);
      const problem = check.findProblem(shop);
      const error = shop.errors[0];
      return problem && error ? `${problem} The page says: ${error}` : problem;
    } catch (error) {
      return `The file doesn't work: ${error instanceof Error ? error.message : error}`;
    } finally {
      shop?.close();
    }
  }
}
