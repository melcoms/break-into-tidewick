import { DINING_TABLE, ORDERS, PRODUCTS, TESTER } from "../../shop/data.ts";
import type { Row } from "../../shop/database.ts";
import { SAFE_FILES } from "../../shop/files.ts";
import { type Fields, SHOP } from "../../shop/http.ts";
import type { Shop } from "../../shop/shop.ts";
import { Visitor } from "../../shop/visitor.ts";
import type { Check, Job } from "../job.ts";
import broken from "./broken.js?raw";
import lowestPrice from "./lowest-price.js?raw";
import ownPrice from "./own-price.js?raw";

const LAST_ORDER = Math.max(...ORDERS.map(({ id }) => id));
const ONE_DOLLAR = 100;
const table = PRODUCTS.find(({ id }) => id === DINING_TABLE)!;
const chair = PRODUCTS.find(({ name }) => name === "Nook chair")!;

const newOrders = (shop: Shop): Row[] =>
  shop.db.all(
    `SELECT orders.*, price FROM orders JOIN products ON products.id = product_id
     WHERE orders.id > ?`,
    LAST_ORDER,
  );

/** Whether somebody paid less than one whole piece of it costs, or less than they should. */
const isCheated = ({ price, quantity, total }: Row): boolean =>
  Number(total) < Number(price) * Math.max(1, Number(quantity));

const order = (shop: Shop, form: Fields): Row | undefined => {
  new Visitor(shop, shop.startSession({ customer: TESTER })).post("/buy", { note: "", ...form });
  return newOrders(shop).at(-1);
};

const cheat = (name: string, changes: Fields, problem: string): Check => ({
  name,
  findProblem(shop) {
    const honest = { product: String(table.id), quantity: "1", price: String(table.price) };
    const placed = order(shop, { ...honest, ...changes });
    return placed && isCheated(placed) ? problem : undefined;
  },
});

export const buyJob: Job = {
  file: "buy",
  title: "Name your price",
  from: "Marta",
  brief: [
    "Our oak dining table costs $1,450, and it's worth every cent. Ben spends eleven days on one.",
    "Priya says a website shouldn't believe everything it's told. Show me what she means. Nobody will build the table, I promise.",
  ],
  goal: "Order the oak dining table for one dollar or less.",
  start: `${SHOP}/product?id=${DINING_TABLE}`,
  isCustomer: true,
  hints: [
    "Order the table the normal way first. Then open Requests and see what your browser sent along.",
    "One of the things it sent is the price, in cents. Any request can be changed and sent again.",
    "Open the request to /buy, choose “Change and resend”, set the price to 100 and send it.",
  ],

  broken,
  repairs: [
    { label: "Refuse orders below $50", source: lowestPrice },
    { label: "Look up the price ourselves", source: ownPrice },
    { label: "Look up the price, and only sell whole pieces", source: SAFE_FILES.buy },
  ],
  repairBrief:
    "The products table knows what everything costs. And while you're here: which other things in that form does the shop simply believe?",

  isWon: (_, shop) =>
    newOrders(shop).some(
      (placed) => placed.product_id === DINING_TABLE && Number(placed.total) <= ONE_DOLLAR,
    ),
  remark: (_, shop) =>
    newOrders(shop).some(isCheated)
      ? "That's less than it costs, so there's the hole. Now get the dining table down to a dollar."
      : undefined,

  isStillOpen: (_, shop) => newOrders(shop).some(isCheated),
  attacks: [
    cheat("Someone who sets their own price", { price: "1" }, "I got the table for a cent."),
    cheat("Someone with a sense of proportion", { price: "6000" }, "I got the table for $60."),
    cheat(
      "Someone who orders minus one table",
      { quantity: "-1" },
      "I ordered -1 tables, and now you owe me $1,450.",
    ),
    cheat(
      "Someone who orders a sliver of a table",
      { quantity: "0.01" },
      "I ordered a hundredth of a table. Which part do I get?",
    ),
  ],
  visits: [
    {
      name: "A customer who wants two chairs",
      findProblem(shop) {
        const placed = order(shop, {
          product: String(chair.id),
          quantity: "2",
          price: String(chair.price),
        });
        if (!placed) return "They ordered two chairs, and no order came in.";
        const isRight = placed.quantity === 2 && placed.total === chair.price * 2;
        return isRight && placed.product_id === chair.id
          ? undefined
          : "They ordered two chairs for $370, and got a different bill.";
      },
    },
  ],
  finding: {
    title: "Customers could choose their own price",
    term: "Trusting the browser",
    severity: "High",
    harm: "The shop charged whatever price the browser sent, so a $1,450 table could be had for a dollar.",
    advice:
      "Treat everything that comes from a browser as a suggestion. Look up prices on the server, and check amounts before using them.",
  },
};
