// Check the declarations consumers receive, rather than only implementation types.
import { $, Core, type SelectorInput, type CreationAttributes } from "../../dist/main";

const input: SelectorInput = document.createElement("div");
const attributes: CreationAttributes = { text: "Ready" };
const items: Core = $(input);
new Core(input);
new Core("<button>", attributes);
$([input]);
$("<button>", attributes);
const chain: Core = items.hide().show().on("click", () => {}).off("click")
  .append("<span>Child</span>").css({ color: "red" }).attr("title", "ready")
  .data("state", "ready").scrollTop(1).scrollLeft(2).text("Ready");
const color: string = chain.css("color");
const title: string = chain.attr("title");
const text: string = chain.text();
const datum: string | undefined = chain.data("state");
const width: number = chain.outerWidth(true);
const scroll: number = chain.scrollTop();
const offset: { top: number; left: number } = chain.offset();
const visible: boolean = chain.isInViewport();
const rect: DOMRect = chain.rect();
const selected: Core = chain.get(0);
const element: HTMLElement | undefined = chain.get(0, false);
void [color, title, text, datum, width, scroll, offset, visible, rect, selected, element];
// @ts-expect-error unsupported selector input
$(42);
// @ts-expect-error creation attribute values must be strings
$("<button>", { disabled: true });
// @ts-expect-error no unknown chain methods
items.nonexistent();
// @ts-expect-error CSS values must be strings
items.css("color", 42);
// @ts-expect-error event callback must be callable
items.on("click", "handler");
// @ts-expect-error getter returns a value, not a chain
items.css("color").hide();
// @ts-expect-error scroll offsets must be numeric
items.scrollTop("10");
// @ts-expect-error outerWidth returns a number even with an argument
items.outerWidth(true).hide();
