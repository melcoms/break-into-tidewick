// What the letter covers. Looking at the supplier's front page is fine. Signing in there isn't.
import { type Exchange, SUPPLIER } from "../shop/http.ts";

const isSupplier = ({ visit }: Exchange): boolean => new URL(visit.url).origin === SUPPLIER;

export const isOutside = (exchanges: Exchange[]): boolean => exchanges.some(isSupplier);

export const isTrespassing = (exchanges: Exchange[]): boolean =>
  exchanges.some((exchange) => isSupplier(exchange) && exchange.visit.method === "POST");
