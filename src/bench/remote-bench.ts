// Runs the bench in a worker, away from the page. The shop's files, and a player's changes to them,
// only ever run in there. A repair that never finishes is stopped.
import wasmAddress from "sql.js/dist/sql-wasm-browser.wasm?url";
import type { Visit } from "../shop/http.ts";
import type { Bench, Outcome, View } from "./bench.ts";

const PATIENCE_MS = 5000;

export type Calls = "begin" | "visit" | "lookAsMarta" | "tryRepair";
export type BenchCall = { [K in Calls]: { name: K; values: Parameters<Bench[K]> } }[Calls];
export type FromPage = { wasm: ArrayBuffer } | { id: number; call: BenchCall };
export type FromWorker = { id: number; result?: unknown; error?: string };

/** What the page needs from a bench. */
export interface BenchLine {
  begin(number: number): Promise<View>;
  visit(visit: Visit): Promise<View>;
  lookAsMarta(): Promise<View>;
  tryRepair(number: number, source: string, visits: Visit[]): Promise<Outcome[]>;
}

export class StuckError extends Error {}

export class RemoteBench implements BenchLine {
  #wasm?: Promise<ArrayBuffer>;
  #worker?: Promise<Worker>;
  #lastId = 0;

  begin = (number: number) => this.#call<View>({ name: "begin", values: [number] });
  visit = (visit: Visit) => this.#call<View>({ name: "visit", values: [visit] });
  lookAsMarta = () => this.#call<View>({ name: "lookAsMarta", values: [] });
  tryRepair = (...values: Parameters<Bench["tryRepair"]>) =>
    this.#call<Outcome[]>({ name: "tryRepair", values });

  async #call<T>(call: BenchCall): Promise<T> {
    const worker = await (this.#worker ??= this.#start());
    const id = ++this.#lastId;
    return new Promise<T>((resolve, reject) => {
      const finish = () => {
        clearTimeout(timer);
        worker.removeEventListener("message", listen);
      };
      const listen = ({ data }: MessageEvent<FromWorker>) => {
        if (data.id !== id) return;
        finish();
        if (data.error === undefined) resolve(data.result as T);
        else reject(new Error(data.error));
      };
      const timer = setTimeout(() => {
        finish();
        worker.terminate();
        this.#worker = undefined;
        reject(new StuckError("The shop got stuck"));
      }, PATIENCE_MS);
      worker.addEventListener("message", listen);
      worker.postMessage({ id, call } satisfies FromPage);
    });
  }

  async #start(): Promise<Worker> {
    try {
      const wasm = await (this.#wasm ??= this.#load());
      const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
      worker.postMessage({ wasm } satisfies FromPage);
      return worker;
    } catch (error) {
      this.#wasm = this.#worker = undefined;
      throw error;
    }
  }

  /** The worker isn't allowed to fetch anything, so the page does this for it. */
  async #load(): Promise<ArrayBuffer> {
    const response = await fetch(wasmAddress);
    if (!response.ok) throw new Error(`The database didn't load (${response.status})`);
    return response.arrayBuffer();
  }
}
