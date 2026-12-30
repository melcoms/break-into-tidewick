// Remembers how far the player is. Kept in this browser only.
import type { Visit } from "../shop/http.ts";

const KEY = "tidewick";

export interface JobRecord {
  /** How many hints the player asked for. */
  hints: number;
  /** What the player did in the shop, to be tried again after the repair. */
  visits: Visit[];
  isIn: boolean;
  /** Repairs that didn't hold. */
  misses: number;
  isRepaired: boolean;
}

export interface Progress {
  records: JobRecord[];
  /** Whether the player tried to sign in somewhere that the letter doesn't cover. */
  hasStrayed: boolean;
  /** For the report. */
  name: string;
  /** When the last job was finished, in ms since 1970. */
  finishedOn?: number;
}

export const newRecord = (): JobRecord => ({
  hints: 0,
  visits: [],
  isIn: false,
  misses: 0,
  isRepaired: false,
});

export function loadProgress(): Progress {
  const empty: Progress = { records: [], hasStrayed: false, name: "" };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Array.isArray(saved?.records) ? { ...empty, ...saved } : empty;
  } catch {
    return empty;
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // It just won't be there after a reload.
  }
}
