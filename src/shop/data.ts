// Everything in Tidewick's database. All of it is made up.

export interface Product {
  id: number;
  name: string;
  /** In cents. */
  price: number;
  about: string;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  address: string;
}

export interface Employee {
  id: number;
  name: string;
  email: string;
  job: string;
  password: string;
  question: string;
  answer: string;
}

export const DINING_TABLE = 1;
export const VELVET_SOFA = 4;
/** The account that the player gets for the test. */
export const TESTER = 7;
export const TESTER_PASSWORD = "walnut-42";
export const MARTA = 1;
export const BEN = 3;

export const PRODUCTS: Product[] = [
  {
    id: DINING_TABLE,
    name: "Halden oak dining table",
    price: 145000,
    about: "Seats eight. Ten if they like each other.",
  },
  { id: 2, name: "Nook chair", price: 18500, about: "Ash, with a woven seat." },
  {
    id: 3,
    name: "O'Malley rocking chair",
    price: 42000,
    about: "Named after the customer who wouldn't get out of it.",
  },
  {
    id: VELVET_SOFA,
    name: "Marlow velvet sofa",
    price: 219000,
    about: "Bottle green. Three seats and one very good corner.",
  },
  { id: 5, name: "Ledge bookshelf", price: 64000, about: "Walnut, five shelves, no wobble." },
  { id: 6, name: "Pebble stool", price: 9500, about: "Small, round and hard to tip over." },
  { id: 7, name: "Drift oak bed", price: 128000, about: "A queen bed that doesn't creak." },
  { id: 8, name: "Tuck side table", price: 16000, about: "Slides under the arm of a sofa." },
];

export const CUSTOMERS: Customer[] = [
  { id: 1, name: "Imogen Falk", email: "imogen@example.com", address: "4 Harbor Steps" },
  { id: 2, name: "Dele Abara", email: "dele@example.com", address: "29 Millrace Road" },
  { id: 3, name: "Rosa Quill", email: "rosa@example.com", address: "The Old Lighthouse, Pier 2" },
  { id: 4, name: "Tomas Reyes", email: "tomas@example.com", address: "117 Larkspur Avenue" },
  { id: 5, name: "June Hollis", email: "june@example.com", address: "8 Teapot Lane" },
  { id: 6, name: "Anders Bloom", email: "anders@example.com", address: "52 Foundry Street" },
  { id: TESTER, name: "Test Customer", email: "tester@example.com", address: "Tidewick IT desk" },
];

export const EMPLOYEES: Employee[] = [
  {
    id: MARTA,
    name: "Marta Osei",
    email: "marta@tidewickfurniture.com",
    job: "Runs the place",
    password: "nine-lanterns-at-low-tide",
    question: "What was the name of your first school?",
    answer: "Saltmarsh Primary",
  },
  {
    id: 2,
    name: "Priya Raman",
    email: "priya@tidewickfurniture.com",
    job: "The IT desk",
    password: "correct-kettle-battery-moss",
    question: "What was the name of your first school?",
    answer: "none-of-your-business-41",
  },
  {
    id: BEN,
    name: "Ben Lindqvist",
    email: "ben@tidewickfurniture.com",
    job: "Runs the workshop",
    password: "dovetail1987",
    question: "What was the name of your first pet?",
    answer: "Pickle",
  },
];

export interface Order {
  id: number;
  customer: number;
  product: number;
  quantity: number;
  note: string;
}

export const ORDERS: Order[] = [
  { id: 1038, customer: 2, product: 2, quantity: 4, note: "" },
  { id: 1039, customer: 5, product: 6, quantity: 1, note: "It's for the cat." },
  { id: 1040, customer: 1, product: 5, quantity: 1, note: "" },
  { id: 1041, customer: 3, product: VELVET_SOFA, quantity: 1, note: "Mind the spiral stairs!" },
  { id: 1042, customer: 6, product: 7, quantity: 1, note: "" },
  { id: 1043, customer: 4, product: DINING_TABLE, quantity: 1, note: "Side gate is open." },
  { id: 1044, customer: TESTER, product: 8, quantity: 1, note: "" },
];
