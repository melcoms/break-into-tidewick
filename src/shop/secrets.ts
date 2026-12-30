// Stand-ins for the shop's cryptography. They only have to look right. Never use them for anything
// real.

function scramble(text: string, seed: number): string {
  let state = seed;
  for (const character of text) {
    state = Math.imul(state ^ character.codePointAt(0)!, 0x5bd1e995);
    state ^= state >>> 13;
  }
  return (state >>> 0).toString(16).padStart(8, "0");
}

const SEEDS = [0x9e3779b9, 0x243f6a88, 0xb7e15162, 0x71374491];

/** Turns a text into 32 characters that don't look like it at all. */
export const hash = (text: string): string => SEEDS.map((seed) => scramble(text, seed)).join("");

/** A new code for a session or a link. */
export const newCode = (): string => hash(crypto.randomUUID());
