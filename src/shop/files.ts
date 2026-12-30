// The shop's files that a player gets to repair. These are the safe versions.
import buy from "./pages/buy.js?raw";
import deliveries from "./pages/deliveries.js?raw";
import order from "./pages/order.js?raw";
import reset from "./pages/reset.js?raw";
import search from "./pages/search.js?raw";

export const SAFE_FILES = { buy, deliveries, order, reset, search };

export type FileName = keyof typeof SAFE_FILES;
export type Files = Record<FileName, string>;
