import { beforeEach, describe, expect, test, vi } from "vitest";
import { $, Core } from "../src/main";
import { $ as internalSelector } from "../src/modules/core";

describe("Public API", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div class="item"></div><div class="item"></div>';
  });

  test("root and internal factories are identical and accept all supported inputs", () => {
    expect($).toBe(internalSelector);
    const element = document.createElement("button");
    expect($(element).get(0, false)).toBe(element);
    expect(new Core(element).hide().show().get(0, false)).toBe(element);
    expect($([element]).get(0, false)).toBe(element);
    expect($(".item").length).toBe(2);
    const created = $("<button>", { text: "Save", type: "button" });
    expect(created).toBeInstanceOf(Core);
    expect(created.text()).toBe("Save");
    expect(created.attr("type")).toBe("button");
  });

  test("mixed DOM, event, attribute, data, and scroll setters retain the same chain", () => {
    const items = $(".item");
    const handler = vi.fn();
    expect(items.hide().show().addClass("active").on("click", handler)
      .attr("title", "Ready").data("state", "ready").scrollTop(12)
      .scrollLeft(7).css("color", "red").trigger("click").off("click", handler))
      .toBe(items);
    expect(handler).toHaveBeenCalledTimes(2);
    items.trigger("click");
    expect(handler).toHaveBeenCalledTimes(2);
    expect(items.hasClass("active")).toBe(true);
    expect(items.attr("title")).toBe("Ready");
    expect(items.data("state")).toBe("ready");
    expect(items.scrollTop()).toBe(12);
    expect(items.scrollLeft()).toBe(7);
    expect(items.css("color")).toBe("rgb(255, 0, 0)");
  });

  test("geometry getters preserve numbers, objects, booleans, and arguments", () => {
    const element = document.querySelector<HTMLElement>(".item");
    if (!element) throw new Error("Missing test fixture");
    Object.defineProperty(element, "offsetWidth", { value: 40 });
    Object.defineProperty(element, "offsetHeight", { value: 20 });
    element.style.cssText = "margin: 2px 3px";
    const items = $(element);
    expect(items.outerWidth()).toBe(40);
    expect(items.outerWidth(true)).toBe(46);
    expect(items.outerHeight(true)).toBe(24);
    expect(items.offset()).toEqual({ top: 0, left: 0 });
    expect(typeof items.isInViewport()).toBe("boolean");
    expect(items.rect().width).toBe(0);
  });

  test("methods returning a new selection retain delegation", () => {
    const items = $(".item");
    expect(items.first().hide().show().css("display", "block").css("display")).toBe("block");
    expect(items.filter(() => true).append("<span>Child</span>").find("span").text()).toBe("Child");
  });

  test("empty selections preserve getter defaults and support no-op setters", () => {
    const empty = $(".missing");
    expect(empty.length).toBe(0);
    expect(empty.exists()).toBe(false);
    expect(empty.text()).toBe("");
    expect(empty.attr("title")).toBe("");
    expect(empty.data("key")).toBeUndefined();
    expect(empty.data()).toBe(empty);
    expect(empty.text("value").attr("title", "value").data("key", "value")
      .data({ key: "other" }).hide().show().on("click", vi.fn()).off("click")).toBe(empty);
    expect(() => empty.width()).toThrow();
    expect(() => empty.css("display")).toThrow();
  });
});
