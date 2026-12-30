// A small code editor: a see-through text area on top of the same code in color.
import { el } from "./dom.ts";
import { highlight } from "./highlight.ts";

export interface Editor {
  element: HTMLElement;
  value: string;
}

export function createEditor(fileName: string, code: string): Editor {
  const colored = el("pre");
  colored.setAttribute("aria-hidden", "true");
  const area = el("textarea");
  area.setAttribute("aria-label", `The code of ${fileName}`);
  area.spellcheck = false;
  area.autocapitalize = "off";
  area.setAttribute("autocorrect", "off");
  area.wrap = "off";

  // The empty line at the end gives a line that was just started its height.
  const draw = () => colored.replaceChildren(...highlight(area.value), "\n ");
  area.addEventListener("input", draw);
  area.value = code;
  draw();

  return {
    element: el("div.editor", el("p.file", fileName), el("div.code", colored, area)),
    get value() {
      return area.value;
    },
    set value(next) {
      area.value = next;
      draw();
    },
  };
}
