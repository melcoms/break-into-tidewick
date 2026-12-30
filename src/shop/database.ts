// A real SQLite database with Tidewick's data in it.
import type { Database as Sqlite, SqlJsStatic, SqlValue } from "sql.js";
import { CUSTOMERS, EMPLOYEES, ORDERS, PRODUCTS, TESTER, TESTER_PASSWORD } from "./data.ts";
import { hash } from "./secrets.ts";

export type Row = Record<string, SqlValue>;

const TABLES = `
  CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, price INTEGER, about TEXT);
  CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, email TEXT, address TEXT, password TEXT);
  CREATE TABLE staff (
    id INTEGER PRIMARY KEY, name TEXT, email TEXT, job TEXT, password TEXT,
    question TEXT, answer TEXT, tries INTEGER DEFAULT 0
  );
  CREATE TABLE orders (
    id INTEGER PRIMARY KEY, customer_id INTEGER, product_id INTEGER,
    quantity INTEGER, total INTEGER, note TEXT
  );
  CREATE VIEW order_details AS
    SELECT orders.*, customers.name AS customer, address, products.name AS product
    FROM orders
    JOIN customers ON customers.id = customer_id
    JOIN products ON products.id = product_id;
  CREATE TABLE sessions (id TEXT PRIMARY KEY, customer_id INTEGER, staff_id INTEGER);
  CREATE TABLE reset_links (token TEXT PRIMARY KEY, staff_id INTEGER);
`;

export class Database {
  #sqlite: Sqlite;

  constructor(sql: SqlJsStatic) {
    this.#sqlite = new sql.Database();
    this.#sqlite.exec(TABLES);
    this.#fill();
  }

  /** Every row that a query finds. Each `?` in it stands for one of the values. */
  all(query: string, ...values: unknown[]): Row[] {
    const statement = this.#sqlite.prepare(query);
    try {
      statement.bind(values.map((value) => (value ?? null) as SqlValue));
      const rows: Row[] = [];
      while (statement.step()) rows.push(statement.getAsObject());
      return rows;
    } finally {
      statement.free();
    }
  }

  /** The first row, if there is one. */
  get(query: string, ...values: unknown[]): Row | undefined {
    return this.all(query, ...values)[0];
  }

  /** Changes something, and gives back the id of the row that was added last. */
  run(query: string, ...values: unknown[]): number {
    this.all(query, ...values);
    return Number(this.get("SELECT last_insert_rowid() AS id")?.id);
  }

  close(): void {
    this.#sqlite.close();
  }

  #fill(): void {
    for (const { id, name, price, about } of PRODUCTS) {
      this.run("INSERT INTO products VALUES (?, ?, ?, ?)", id, name, price, about);
    }
    for (const { id, name, email, address } of CUSTOMERS) {
      const password = hash(id === TESTER ? TESTER_PASSWORD : `${email}, long and random`);
      this.run("INSERT INTO customers VALUES (?, ?, ?, ?, ?)", id, name, email, address, password);
    }
    for (const { id, name, email, job, password, question, answer } of EMPLOYEES) {
      this.run(
        `INSERT INTO staff (id, name, email, job, password, question, answer)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        ...[id, name, email, job, hash(password), question, answer],
      );
    }
    for (const { id, customer, product, quantity, note } of ORDERS) {
      this.run(
        `INSERT INTO orders
         SELECT ?, ?, id, ?, price * ?, ? FROM products WHERE id = ?`,
        ...[id, customer, quantity, quantity, note, product],
      );
    }
  }
}
