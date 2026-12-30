// The letter that makes this a test and not a crime.
import { SHOP } from "../shop/http.ts";
import { $, button, el } from "./dom.ts";

export const createLetter = (): HTMLElement =>
  el(
    "article.letter",
    el("p", "To whoever finds this person in our shop,"),
    el(
      "p",
      "They're allowed to be there. We're opening a website, and I've asked them to break into it before somebody else does. They may try anything they like on ",
      el("b", new URL(SHOP).host),
      ", as long as they tell us what they found and help us fix it.",
    ),
    el(
      "p",
      "This letter is for our own shop only. It doesn't cover our suppliers or anybody else, however wide open their door is.",
    ),
    el("p.signed", "Marta Osei"),
    el("p.note", "Tidewick Furniture"),
  );

export function setUpLetter(): void {
  const dialog = $<HTMLDialogElement>("letter");
  dialog.append(
    createLetter(),
    button("next", "Back to work", () => dialog.close()),
  );
  $("show-letter").addEventListener("click", () => dialog.showModal());
}
