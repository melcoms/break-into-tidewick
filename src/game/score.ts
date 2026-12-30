// Half of the points are for getting in, and half for the repair.
import type { JobRecord, Progress } from "./progress.ts";

const HALF = 10;
const PER_HINT = 2;
const PER_MISS = 2;
const LEAST = 4;
/** What it costs to go somewhere that the letter doesn't cover. */
export const STRAYED = 10;
export const BEST_FOR_JOB = 2 * HALF;

const lose = (count: number, each: number): number => Math.max(LEAST, HALF - count * each);

export const scoreOf = ({ hints, isIn, misses, isRepaired }: JobRecord): number =>
  (isIn ? lose(hints, PER_HINT) : 0) + (isRepaired ? lose(misses, PER_MISS) : 0);

export function totalOf({ records, hasStrayed }: Progress): number {
  const points = records.reduce((sum, record) => sum + scoreOf(record), 0);
  return Math.max(0, points - (hasStrayed ? STRAYED : 0));
}
