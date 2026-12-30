// The forms for staff who forgot their password.
import type { Row } from "./database.ts";
import { escape, page } from "./html.ts";
import type { Answer } from "./http.ts";

export const resetForm = (problem = "This is for people who work at Tidewick."): Answer =>
  page(
    "Forgot your password?",
    `<p>${escape(problem)}</p>`,
    `<form action="/reset" method="post">
    <label>Your work email <input name="email" type="email" required></label>
    <button>Next</button>
  </form>`,
  );

export const questionForm = (person: Row, problem = "Only you would know this."): Answer =>
  page(
    "Is it really you?",
    `<p>${escape(problem)}</p>`,
    `<form action="/reset" method="post">
    <input type="hidden" name="email" value="${escape(person.email)}">
    <label>${escape(person.question)} <input name="answer" required></label>
    <button>Next</button>
  </form>`,
  );

export const newPasswordForm = (token: string): Answer =>
  page(
    "Choose a new password",
    `<form action="/reset/new" method="post">
    <input type="hidden" name="token" value="${escape(token)}">
    <label>New password <input name="password" type="password" required></label>
    <button>Save</button>
  </form>`,
  );

export const loginForm = (problem = ""): Answer =>
  page(
    "Sign in",
    `<p>${escape(problem)}</p>`,
    `<form action="/login" method="post">
    <label>Email <input name="email" type="email" required></label>
    <label>Password <input name="password" type="password" required></label>
    <button>Sign in</button>
  </form>`,
    `<p><a href="/reset">Work here, and forgot your password?</a></p>`,
  );

/** Compares two answers without fussing over capitals and spaces. */
export function sameWords(one: unknown, other: unknown): boolean {
  const plain = (text: unknown) => String(text).trim().toLowerCase();
  return plain(one) === plain(other);
}
