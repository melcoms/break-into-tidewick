// Colors code. Knows just enough JavaScript for the files in this game.
import { el } from "./dom.ts";

const TOKENS = new RegExp(
  [
    String.raw`(?<comment>\/\/.*)`,
    String.raw`(?<text>"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\`(?:\\.|[^\`\\])*\`)`,
    String.raw`(?<word>\b(?:const|let|function|return|if|else|for|of|in|new|throw|true|false|null|undefined)\b)`,
    String.raw`(?<number>\b\d+\b)`,
    String.raw`(?<call>\b\w+(?=\())`,
  ].join("|"),
  "g",
);

export function highlight(code: string): Node[] {
  const nodes: Node[] = [];
  let end = 0;
  for (const match of code.matchAll(TOKENS)) {
    const [kind] = Object.entries(match.groups!).find(([, found]) => found !== undefined)!;
    nodes.push(new Text(code.slice(end, match.index)), el(`span.${kind}`, match[0]));
    end = match.index + match[0].length;
  }
  return [...nodes, new Text(code.slice(end))];
}
