import { describe, expect, test } from "vitest";
import { $, Core, Chrono } from "@quokka";
import { Core as ModuleCore, Chrono as ModuleChrono } from "@modules";
import { $ as internalSelector } from "@modules/core";
import { css } from "@utils";
import { css as animationCss } from "@utils/animations";

describe("Import aliases", () => {
  test("bare and subpath imports share the canonical implementations", () => {
    expect(Core).toBe(ModuleCore);
    expect(Chrono).toBe(ModuleChrono);
    expect($).toBe(internalSelector);
    expect(css).toBe(animationCss);
    const element = document.createElement("div");
    const selection = $(element);
    expect(css.call(selection, "color", "red")).toBe(selection);
    expect(selection.css("color")).toBe("rgb(255, 0, 0)");
  });
});
