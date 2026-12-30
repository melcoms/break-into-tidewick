// The pretend shop: takes a visit and answers it, like a web server would.
import type { SqlJsStatic } from "sql.js";
import { Database, type Row } from "./database.ts";
import { type Files, type FileName, SAFE_FILES } from "./files.ts";
import { questionForm, resetForm, sameWords } from "./forms.ts";
import {
  dollars,
  escape,
  orderDetails,
  page,
  productList,
  redirect,
  refuse,
  searchBox,
} from "./html.ts";
import { type Answer, type PageRequest, SHOP, SUPPLIER, type Visit } from "./http.ts";
import { newCode } from "./secrets.ts";
import { STANDARD_PAGES } from "./standard-pages.ts";
import { answerForSupplier } from "./supplier.ts";

type Page = (request: PageRequest) => Answer;

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

const PATH_OF_FILE: Record<FileName, string> = {
  buy: "/buy",
  deliveries: "/staff/deliveries",
  order: "/order",
  reset: "/reset",
  search: "/search",
};

export class Shop {
  readonly db: Database;
  readonly mails: Mail[] = [];
  /** What went wrong in a page's code. */
  readonly errors: string[] = [];
  #pages = new Map<string, Page>();

  /** `changed` replaces some of the shop's files, with a hole in them or a player's repair. */
  constructor(sql: SqlJsStatic, changed: Partial<Files> = {}) {
    this.db = new Database(sql);
    for (const [path, page] of Object.entries(STANDARD_PAGES)) {
      this.#pages.set(path, (request) => page(request, this));
    }
    const files = { ...SAFE_FILES, ...changed };
    for (const name of Object.keys(files) as FileName[]) {
      this.#pages.set(PATH_OF_FILE[name], this.#compile(name, files[name]));
    }
  }

  answer(visit: Visit, cookies: Record<string, string>): Answer {
    const { origin, pathname, searchParams } = new URL(visit.url);
    if (origin === SUPPLIER) return answerForSupplier(visit);
    if (origin !== SHOP) return refuse("This browser only reaches Tidewick's shop.", 502);

    const request: PageRequest = {
      method: visit.method,
      path: pathname,
      query: Object.fromEntries(searchParams),
      form: visit.form ?? {},
      cookies,
    };
    const answerPage = this.#pages.get(pathname);
    if (!answerPage) return refuse("There's nothing here.", 404);
    try {
      return answerPage(request);
    } catch (error) {
      // The shop isn't open yet, so it still shows what went wrong.
      this.errors.push(String(error));
      return { ...page("Something broke", `<pre>${escape(error)}</pre>`), status: 500 };
    }
  }

  /** Signs somebody in, and gives back their session. */
  startSession(who: { customer: number } | { staff: number }): string {
    const id = newCode();
    const customer = "customer" in who ? who.customer : null;
    const staff = "staff" in who ? who.staff : null;
    this.db.run("INSERT INTO sessions VALUES (?, ?, ?)", id, customer, staff);
    return id;
  }

  customerOf(request: PageRequest): Row | undefined {
    return this.db.get(
      `SELECT customers.* FROM customers JOIN sessions ON customer_id = customers.id
       WHERE sessions.id = ?`,
      request.cookies.session,
    );
  }

  employeeOf(request: PageRequest): Row | undefined {
    return this.db.get(
      `SELECT staff.* FROM staff JOIN sessions ON staff_id = staff.id WHERE sessions.id = ?`,
      request.cookies.session,
    );
  }

  close(): void {
    this.db.close();
  }

  /** Turns a file into a function that can use the shop's tools by name. */
  #compile(name: FileName, source: string): Page {
    const tools = this.#tools();
    const load = new Function(...Object.keys(tools), `"use strict";\n${source}\nreturn ${name};`);
    const code = load(...Object.values(tools));
    return (request) => code(request, this.db);
  }

  #tools() {
    return {
      page,
      redirect,
      refuse,
      escape,
      dollars,
      searchBox,
      productList,
      orderDetails,
      resetForm,
      questionForm,
      sameWords,
      signedIn: (request: PageRequest) => this.customerOf(request),
      isStaff: (request: PageRequest) => this.employeeOf(request) !== undefined,
      mail: (to: string, subject: string, text: string) => {
        this.mails.push({ to, subject, text });
      },
      newResetLink: (person: Row) => {
        const token = newCode();
        this.db.run("INSERT INTO reset_links VALUES (?, ?)", token, person.id);
        return `/reset/new?token=${token}`;
      },
    };
  }
}
