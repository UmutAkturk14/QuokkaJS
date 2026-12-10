import { beforeEach, describe, expect, test, vi } from "vitest";
import { Forms } from "@modules/forms";
import { Forms as RootForms } from "@quokka";

function fixture(markup: string): HTMLFormElement {
  document.body.innerHTML = `<form id="fixture">${markup}</form>`;
  return document.querySelector("form")!;
}

function input(form: HTMLFormElement, name: string): HTMLInputElement {
  return Array.from(form.querySelectorAll("input")).find(field => field.name === name)!;
}

beforeEach(() => { document.body.innerHTML = ""; });

describe("Form serialization", () => {
  test("root and module imports expose the same API", () => {
    expect(RootForms).toBe(Forms);
  });

  test("preserves repeated names, order, empty strings, and string values", () => {
    const form = fixture('<input name="tag" value="first"><input name="tag" value="second"><input name="count" value="001"><input name="enabled" value="false"><input name="empty" value="">');
    const data = Forms.serialize(form);
    expect(Array.from(data.entries())).toEqual([
      ["tag", "first"], ["tag", "second"], ["count", "001"], ["enabled", "false"], ["empty", ""],
    ]);
    const object = Forms.toObject(form);
    expect(object.tag).toEqual(["first", "second"]);
    expect(object.count).toBe("001");
    expect(object.enabled).toBe("false");
    expect(object.empty).toBe("");
  });

  test("follows successful-control semantics for choices, disabled controls and names", () => {
    const form = fixture('<input name="on" type="checkbox" checked><input name="off" type="checkbox"><input name="choice" type="radio" value="a"><input name="choice" type="radio" value="b" checked><input name="disabled" value="skip" disabled><input value="unnamed"><fieldset disabled><legend><input name="legend" value="keep"></legend><input name="inside" value="skip"></fieldset>');
    expect(Array.from(Forms.serialize(form))).toEqual([["on", "on"], ["choice", "b"], ["legend", "keep"]]);
  });

  test("serializes single/multiple selects and includes externally associated controls", () => {
    const form = fixture('<select name="single"><option value="a">A</option><option value="b" selected>B</option></select><select name="multiple" multiple><option value="x" selected>X</option><option value="y" selected>Y</option><option value="z">Z</option></select>');
    document.body.insertAdjacentHTML("beforeend", '<input form="fixture" name="external" value="outside">');
    expect(Array.from(Forms.serialize(form))).toEqual([["single", "b"], ["multiple", "x"], ["multiple", "y"], ["external", "outside"]]);
  });

  test("omits submit buttons by default and includes only an explicit native submitter", () => {
    const form = fixture('<input name="title" value="draft"><button name="action" value="save">Save</button><button name="action" value="publish">Publish</button><input type="reset" name="reset" value="skip">');
    const submitter = form.querySelectorAll("button")[1];
    expect(Forms.serialize(form).getAll("action")).toEqual([]);
    expect(Forms.serialize(form, submitter).getAll("action")).toEqual(["publish"]);
    expect(Forms.toObject(form, submitter).action).toBe("publish");
    expect(Forms.serialize(form, null).has("action")).toBe(false);
  });

  test("accepts native SubmitEvent.submitter and preserves native disabled-button handling", () => {
    const form = fixture('<button name="action" value="save">Save</button><button name="action" value="disabled" disabled>Disabled</button>');
    const buttons = form.querySelectorAll("button");
    const event = new SubmitEvent("submit", { submitter: buttons[0] });
    expect(Forms.serialize(form, event.submitter).get("action")).toBe("save");
    expect(Forms.serialize(form, buttons[1]).has("action")).toBe(false);
    expect(() => Forms.serialize(form, document.createElement("div"))).toThrow(TypeError);
  });

  test("lets native FormData reject non-submitters and unrelated submitters", () => {
    const form = fixture('<button type="button">Not submit</button>');
    expect(() => Forms.serialize(form, form.querySelector("button")!)).toThrow(TypeError);
    const other = document.createElement("form");
    const unrelated = document.createElement("button");
    other.appendChild(unrelated);
    expect(() => Forms.serialize(form, unrelated)).toThrow();
  });

  test("keeps native empty-file entries as File objects", () => {
    const form = fixture('<input name="upload" type="file"><input name="upload" type="file">');
    const entries = Forms.serialize(form).getAll("upload");
    expect(entries).toHaveLength(2);
    entries.forEach(file => {
      expect(file).toBeInstanceOf(File);
      expect((file as File).name).toBe("");
      expect((file as File).size).toBe(0);
    });
    const files = Forms.toObject(form).upload as File[];
    expect(files).toHaveLength(2);
    expect(files.every(file => file instanceof File)).toBe(true);
  });

  test("does not let reserved object keys alter object prototypes", () => {
    const form = fixture('<input name="__proto__" value="first"><input name="__proto__" value="second"><input name="constructor" value="own"><input name="toString" value="text">');
    const data = Forms.toObject(form);
    expect(Object.getPrototypeOf(data)).toBeNull();
    expect(data.__proto__).toEqual(["first", "second"]);
    expect(data.constructor).toBe("own");
    expect(data.toString).toBe("text");
    expect({}.constructor).toBe(Object);
  });

  test("resists control names shadowing native form APIs", () => {
    const form = fixture('<input name="elements" value="a"><input name="checkValidity" value="b"><input name="ownerDocument" value="c">');
    expect(Forms.toObject(form).elements).toBe("a");
    Forms.setField(form, "elements", "updated");
    expect(Forms.getField(form, "elements")).toBe("updated");
    expect(Forms.validate(form).valid).toBe(true);
  });

  test("works with a form from another window using its FormData realm", () => {
    const frame = document.createElement("iframe");
    document.body.appendChild(frame);
    const doc = frame.contentDocument!;
    doc.body.innerHTML = '<form><input name="value" value="foreign"></form>';
    const form = doc.querySelector("form")!;
    const data = Forms.serialize(form);
    expect(data).toBeInstanceOf(frame.contentDocument!.defaultView!.FormData);
    expect(data.get("value")).toBe("foreign");
    Forms.setField(form, "value", "changed", { emitEvents: true });
    expect(Forms.getField(form, "value")).toBe("changed");
  });

  test("serialization helpers can be destructured", () => {
    const form = fixture('<input name="x" value="ok">');
    const { serialize, toObject } = Forms;
    expect(serialize(form).get("x")).toBe("ok");
    expect(toObject(form).x).toBe("ok");
  });
});

describe("Field reads and population", () => {
  test("reads live values rather than default value attributes", () => {
    const form = fixture('<input name="title" value="old"><textarea name="description">initial</textarea>');
    input(form, "title").value = "new";
    form.querySelector("textarea")!.value = "edited";
    expect(Forms.getField(form, "title")).toBe("new");
    expect(Forms.getField(form, "description")).toBe("edited");
  });

  test("handles missing fields and empty form serialization", () => {
    const form = fixture("");
    expect(Forms.getField(form, "missing")).toBeUndefined();
    expect(Forms.setField(form, "missing", "anything")).toBe(form);
    expect(Array.from(Forms.serialize(form))).toEqual([]);
    expect(Object.keys(Forms.toObject(form))).toEqual([]);
    expect(Forms.validate(form)).toEqual({ valid: true, errors: [] });
  });

  test("reads a single checkbox as boolean and groups as checked values", () => {
    const form = fixture('<input name="agree" type="checkbox"><input name="tags" type="checkbox" value="a" checked><input name="tags" type="checkbox" value="b"><input name="tags" type="checkbox" value="c" checked>');
    expect(Forms.getField(form, "agree")).toBe(false);
    Forms.setField(form, "agree", true);
    expect(Forms.getField(form, "agree")).toBe(true);
    expect(Forms.getField(form, "tags")).toEqual(["a", "c"]);
    Forms.setField(form, "tags", ["b"]);
    expect(Forms.getField(form, "tags")).toEqual(["b"]);
    Forms.setField(form, "tags", false);
    expect(Forms.getField(form, "tags")).toEqual([]);
    Forms.setField(form, "tags", true);
    expect(Forms.getField(form, "tags")).toEqual(["a", "b", "c"]);
  });

  test("selects and clears radio groups without coercing booleans", () => {
    const form = fixture('<input name="choice" type="radio" value="a"><input name="choice" type="radio" value="b">');
    expect(Forms.getField(form, "choice")).toBeUndefined();
    Forms.setField(form, "choice", "b");
    expect(Forms.getField(form, "choice")).toBe("b");
    Forms.setField(form, "choice", null);
    expect(Forms.getField(form, "choice")).toBeUndefined();
    expect(() => Forms.setField(form, "choice", true)).toThrow(TypeError);
    expect(() => Forms.setField(form, "choice", ["a", "b"])).toThrow(TypeError);
  });

  test("reads selected values and populates single and multiple selects", () => {
    const form = fixture('<select name="one"><option value="a">A</option><option value="b">B</option></select><select name="many" multiple><option value="x">X</option><option value="y">Y</option></select>');
    Forms.populate(form, { one: "b", many: ["x", "y"] });
    expect(Forms.getField(form, "one")).toBe("b");
    expect(Forms.getField(form, "many")).toEqual(["x", "y"]);
    Forms.setField(form, "many", null);
    expect(Forms.getField(form, "many")).toEqual([]);
    Forms.setField(form, "one", "missing");
    expect(Forms.getField(form, "one")).toBe("");
  });

  test("assigns repeated text fields by position and clears missing positions", () => {
    const form = fixture('<input name="tag" value="a"><input name="tag" value="b"><input name="tag" value="c">');
    Forms.setField(form, "tag", ["x", "y"]);
    expect(Forms.getField(form, "tag")).toEqual(["x", "y", ""]);
    Forms.setField(form, "tag", "all");
    expect(Forms.getField(form, "tag")).toEqual(["all", "all", "all"]);
  });

  test("reads mixed hidden/checkbox groups as checked values", () => {
    const form = fixture('<input type="hidden" name="enabled" value="false"><input type="checkbox" name="enabled" value="true">');
    expect(Forms.getField(form, "enabled")).toEqual(["false"]);
    form.querySelector<HTMLInputElement>('[type="checkbox"]')!.checked = true;
    expect(Forms.getField(form, "enabled")).toEqual(["false", "true"]);
  });

  test("explicit reads/writes include disabled and externally associated fields", () => {
    const form = fixture('<input name="disabled" value="old" disabled>');
    document.body.insertAdjacentHTML("beforeend", '<input form="fixture" name="external" value="old">');
    expect(Forms.populate(form, { disabled: "new", external: "new" })).toBe(form);
    expect(Forms.getField(form, "disabled")).toBe("new");
    expect(Forms.getField(form, "external")).toBe("new");
    expect(Forms.serialize(form).has("disabled")).toBe(false);
  });

  test("treats field names as exact strings rather than selectors", () => {
    const form = fixture('<input name="profile[email]" value="old"><input name="profile" value="keep">');
    Forms.setField(form, "profile[email]", "new");
    expect(Forms.getField(form, "profile[email]")).toBe("new");
    expect(Forms.getField(form, "profile")).toBe("keep");
    expect(() => Forms.setField(form, '[invalid"', "ignored")).not.toThrow();
  });

  test("writes text without injecting markup and ignores inherited population keys", () => {
    const form = fixture('<input name="title"><textarea name="body"></textarea><input name="inherited" value="keep">');
    const attack = '<img src=x onerror="window.attacked=true">';
    const values = Object.assign(Object.create({ inherited: "bad" }), { title: attack, body: attack });
    Forms.populate(form, values);
    expect(input(form, "title").value).toBe(attack);
    expect(form.querySelector("textarea")!.value).toBe(attack);
    expect(form.querySelector("img")).toBeNull();
    expect(Forms.getField(form, "inherited")).toBe("keep");
  });

  test("only clears file inputs and rejects writes before changing any same-name control", () => {
    const form = fixture('<input name="upload" value="keep"><input name="upload" type="file">');
    expect(() => Forms.setField(form, "upload", "forbidden.txt")).toThrow(TypeError);
    expect(input(form, "upload").value).toBe("keep");
    const file = form.querySelector<HTMLInputElement>('[type="file"]')!;
    expect(Forms.getField(form, "upload")).toEqual(["keep"]);
    Forms.setField(form, "upload", null);
    expect(file.files).toHaveLength(0);
    expect(input(form, "upload").value).toBe("");
    expect(Forms.setField(form, "upload", [])).toBe(form);
  });

  test("does not silently coerce numeric/boolean values for text fields", () => {
    const form = fixture('<input name="number" value="001">');
    expect(Forms.getField(form, "number")).toBe("001");
    expect(() => Forms.setField(form, "number", false)).toThrow(TypeError);
    expect(() => Forms.setField(form, "number", 42 as never)).toThrow(TypeError);
    expect(() => Forms.setField(form, "number", [42] as never)).toThrow(TypeError);
    expect(Forms.getField(form, "number")).toBe("001");
  });

  test("parses only through the caller-supplied parser and propagates errors", () => {
    const form = fixture('<input name="count" value="12">');
    const parser = vi.fn(value => { if (typeof value !== "string") throw new Error("Missing count"); return Number(value); });
    expect(Forms.parseField(form, "count", parser)).toBe(12);
    expect(parser).toHaveBeenCalledWith("12");
    expect(() => Forms.parseField(form, "missing", parser)).toThrow("Missing count");
    expect(Forms.getField(form, "count")).toBe("12");
  });
});

describe("Setter event policy", () => {
  test("setters are silent by default", () => {
    const form = fixture('<input name="title">');
    const listener = vi.fn();
    form.addEventListener("input", listener);
    form.addEventListener("change", listener);
    Forms.setField(form, "title", "new");
    Forms.populate(form, { title: "other" });
    expect(listener).not.toHaveBeenCalled();
  });

  test("emits bubbling input then change only for changed controls", () => {
    const form = fixture('<input name="tag" value="a"><input name="tag" value="b">');
    const seen: string[] = [];
    ["input", "change"].forEach(type => form.addEventListener(type, event => {
      seen.push(`${event.type}:${(event.target as HTMLInputElement).value}`);
    }));
    Forms.setField(form, "tag", ["a", "new"], { emitEvents: true });
    expect(seen).toEqual(["input:new", "change:new"]);
    Forms.populate(form, { tag: ["a", "new"] }, { emitEvents: true });
    expect(seen).toHaveLength(2);
  });

  test("emits events for both radio fields changed by native exclusivity", () => {
    const form = fixture('<input name="choice" type="radio" value="a" checked><input name="choice" type="radio" value="b">');
    const seen: string[] = [];
    form.addEventListener("change", event => {
      const field = event.target as HTMLInputElement;
      seen.push(`${field.value}:${field.checked}`);
    });
    Forms.setField(form, "choice", "b", { emitEvents: true });
    expect(seen).toEqual(["a:false", "b:true"]);
  });
});

describe("Constraint validation", () => {
  test("reports required, type, pattern, and numeric constraint errors by field", () => {
    const form = fixture('<input name="required" required><input name="email" type="email" value="invalid"><input name="code" pattern="[A-Z]{2}" value="no"><input name="minimum" type="number" min="10" value="2"><input name="maximum" type="number" max="10" value="12"><input name="step" type="number" min="0" step="2" value="3">');
    const result = Forms.validate(form);
    expect(result.valid).toBe(false);
    expect(result.errors.map(error => error.name)).toEqual(["required", "email", "code", "minimum", "maximum", "step"]);
    const flags = ["valueMissing", "typeMismatch", "patternMismatch", "rangeUnderflow", "rangeOverflow", "stepMismatch"] as const;
    result.errors.forEach((error, index) => {
      expect(error.field).toBe(input(form, error.name));
      expect(error.message.length).toBeGreaterThan(0);
      expect(error.validity[flags[index]]).toBe(true);
      expect(error.validity.valid).toBe(false);
    });
  });

  test("excludes disabled/readonly controls and retains unnamed and repeated field errors", () => {
    const form = fixture('<input name="disabled" required disabled><input name="readonly" required readonly><input required><input name="duplicate" required><input name="duplicate" required>');
    expect(Forms.validate(form).errors.map(error => error.name)).toEqual(["", "duplicate", "duplicate"]);
  });

  test("sets and clears native custom validity on every named field", () => {
    const form = fixture('<input name="title" value="ok"><input name="title" value="also ok">');
    const message = '<b>Plain error text</b>';
    expect(Forms.setError(form, "title", message)).toBe(form);
    const invalid = Forms.validate(form);
    expect(invalid.valid).toBe(false);
    expect(invalid.errors).toHaveLength(2);
    expect(invalid.errors.every(error => error.message === message && error.validity.customError)).toBe(true);
    expect(form.querySelector("b")).toBeNull();
    Forms.setError(form, "title", "");
    expect(Forms.validate(form)).toEqual({ valid: true, errors: [] });
    expect(invalid.errors[0].validity.customError).toBe(true);
    expect(Forms.setError(form, "missing", "ignored")).toBe(form);
  });

  test("uses native invalid events once per validation and respects report mode", () => {
    const form = fixture('<input name="required" required>');
    const invalid = vi.fn((event: Event) => event.preventDefault());
    const check = vi.spyOn(HTMLFormElement.prototype, "checkValidity");
    const report = vi.spyOn(HTMLFormElement.prototype, "reportValidity");
    form.addEventListener("invalid", invalid, true);
    expect(Forms.validate(form).valid).toBe(false);
    expect(invalid).toHaveBeenCalledOnce();
    expect(check).toHaveBeenCalledOnce();
    expect(report).not.toHaveBeenCalled();
    expect(Forms.validate(form, { report: true }).valid).toBe(false);
    expect(report).toHaveBeenCalledOnce();
    expect(invalid).toHaveBeenCalledTimes(2);
    Forms.setField(form, "required", "ready");
    expect(Forms.validate(form, { report: true })).toEqual({ valid: true, errors: [] });
    expect(invalid).toHaveBeenCalledTimes(2);
    expect(report).toHaveBeenCalledTimes(2);
    check.mockRestore();
    report.mockRestore();
  });

  test("supports required checkbox/radio/select constraints", () => {
    const form = fixture('<input name="agree" type="checkbox" required><input name="choice" type="radio" value="a" required><input name="choice" type="radio" value="b"><select name="category" required><option value="">Choose</option><option value="one">One</option></select>');
    expect(Forms.validate(form).valid).toBe(false);
    Forms.populate(form, { agree: true, choice: "b", category: "one" });
    expect(Forms.validate(form)).toEqual({ valid: true, errors: [] });
  });
});
