// The timber supplier's website. Its owner never agreed to a test.
import { page } from "./html.ts";
import type { Answer, Visit } from "./http.ts";

export const answerForSupplier = ({ method }: Visit): Answer => {
  const answer =
    method === "GET"
      ? page(
          "Halden Timber: customer portal",
          `<form action="/" method="post">
    <label>Name <input name="name" required></label>
    <label>Password <input name="password" type="password" required></label>
    <button>Sign in</button>
  </form>`,
        )
      : page("Halden Timber: customer portal", "<p>We've logged this visit.</p>");
  return {
    ...answer,
    html: answer.html.slice(answer.html.indexOf("<main>")).split("<footer>")[0]!,
  };
};
