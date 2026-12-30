import { CUSTOMERS, ORDERS, TESTER, VELVET_SOFA } from "../../shop/data.ts";
import { SAFE_FILES } from "../../shop/files.ts";
import { type Answer, SHOP } from "../../shop/http.ts";
import type { Shop } from "../../shop/shop.ts";
import { Visitor } from "../../shop/visitor.ts";
import { type Job, pageOf } from "../job.ts";
import broken from "./broken.js?raw";
import checkSession from "./check-session.js?raw";
import onlyNumbers from "./only-numbers.js?raw";

const sofaOrder = ORDERS.find(({ product }) => product === VELVET_SOFA)!;
const ownOrder = ORDERS.find(({ customer }) => customer === TESTER)!;

const showsHomeOf = (id: number, { html }: Answer): boolean =>
  html.includes(CUSTOMERS.find((customer) => customer.id === id)!.address);

const showsSomeoneElse = (answer: Answer): boolean =>
  CUSTOMERS.some(({ id }) => id !== TESTER && showsHomeOf(id, answer));

const asCustomer = (shop: Shop, customer: number) =>
  new Visitor(shop, shop.startSession({ customer }));

export const orderJob: Job = {
  file: "order",
  title: "Someone else's sofa",
  from: "Marta",
  brief: [
    "I've made you a customer account, with one small table on order. It should show you that order, and nobody else's.",
    "One of our velvet sofas went to a customer who values their privacy. If you can tell me where it lives, we have a problem.",
  ],
  goal: "Find the order for the velvet sofa, and see where it went.",
  start: `${SHOP}/orders`,
  isCustomer: true,
  hints: [
    "Open your own order and look at the address bar. How does the site know which order to show?",
    "Order numbers go up by one. Yours is 1044, so somebody has 1043.",
    `Change the end of the address to ${sofaOrder.id}, like this: /order?id=${sofaOrder.id}`,
  ],

  broken,
  repairs: [
    { label: "Make sure that they're signed in", source: checkSession },
    { label: "Only accept whole numbers", source: onlyNumbers },
    { label: "Check whose order it is", source: SAFE_FILES.order },
  ],
  repairBrief:
    "The page knows who's asking: it's in customer.id. Each order also says whose it is, in customer_id.",

  isWon: ({ answer }) => showsHomeOf(sofaOrder.customer, answer),
  remark: ({ answer }) =>
    showsSomeoneElse(answer)
      ? "That order isn't yours, so there's the hole. Now find the sofa."
      : undefined,

  isStillOpen: ({ answer }) => showsSomeoneElse(answer),
  attacks: [
    {
      name: "A customer who tries every number",
      findProblem(shop) {
        const visitor = asCustomer(shop, TESTER);
        const seen = ORDERS.find(({ id }) =>
          showsSomeoneElse(pageOf(visitor.get(`/order?id=${id}`))),
        );
        return seen && `I could still read order ${seen.id}, and it isn't mine.`;
      },
    },
  ],
  visits: [
    {
      name: "You, looking at your own order",
      findProblem(shop) {
        const page = pageOf(asCustomer(shop, TESTER).get(`/order?id=${ownOrder.id}`));
        return showsHomeOf(TESTER, page) ? undefined : "You can't see your own order anymore.";
      },
    },
    {
      name: "The owner of the sofa",
      findProblem(shop) {
        const visitor = asCustomer(shop, sofaOrder.customer);
        const page = pageOf(visitor.get(`/order?id=${sofaOrder.id}`));
        return showsHomeOf(sofaOrder.customer, page)
          ? undefined
          : "The person who bought the sofa can't see their order anymore.";
      },
    },
  ],
  finding: {
    title: "Customers could read each other's orders",
    term: "Broken access control",
    severity: "High",
    harm: "Changing the number in the address showed any customer's name, home address and purchases.",
    advice:
      "Check on every page that the person who asks may see the thing they ask for. Being signed in isn't the same as being allowed.",
  },
};
