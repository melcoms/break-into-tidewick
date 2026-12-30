// The other end of RemoteBench. The site's headers keep this worker from reaching any network.
import initSqlJs from "sql.js";
import { Bench } from "./bench.ts";
import type { BenchCall, FromPage, FromWorker } from "./remote-bench.ts";

let bench: Promise<Bench>;

const openBench = async (wasmBinary: ArrayBuffer): Promise<Bench> =>
  new Bench(await initSqlJs({ wasmBinary }));

function run(on: Bench, { name, values }: BenchCall): unknown {
  switch (name) {
    case "begin":
      return on.begin(...values);
    case "visit":
      return on.visit(...values);
    case "lookAsMarta":
      return on.lookAsMarta();
    case "tryRepair":
      return on.tryRepair(...values);
  }
}

async function answer(id: number, call: BenchCall): Promise<FromWorker> {
  try {
    return { id, result: run(await bench, call) };
  } catch (error) {
    return { id, error: String(error) };
  }
}

addEventListener("message", async ({ data }: MessageEvent<FromPage>) => {
  if ("wasm" in data) bench = openBench(data.wasm);
  else postMessage(await answer(data.id, data.call));
});
