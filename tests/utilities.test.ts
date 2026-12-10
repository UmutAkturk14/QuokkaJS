import { afterEach, describe, expect, test, vi } from "vitest";
import { Utilities } from "@modules/utilities";

afterEach(() => { vi.useRealTimers(); });

describe("Utility behavior", () => {
  test.each([false, 0, "", null, undefined, NaN])("classifies falsy value %s", value => {
    expect(Utilities.isFalsy(value)).toBe(true);
    expect(Utilities.isTruthy(value)).toBe(false);
  });
  test.each([true, 1, "false", [], {}])("classifies truthy value %s", value => {
    expect(Utilities.isTruthy(value)).toBe(true);
    expect(Utilities.isFalsy(value)).toBe(false);
  });
  test("clones nested values and cycles without sharing mutable state", () => {
    const source = { nested: { values: [1, 2] }, date: new Date(0), map: new Map([["key", { value: 1 }]]) };
    const copy = Utilities.deepClone(source);
    copy.nested.values.push(3);
    copy.map.get("key")!.value = 2;
    expect(source.nested.values).toEqual([1, 2]);
    expect(source.map.get("key")!.value).toBe(1);
    expect(copy.date.getTime()).toBe(0);
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    const cloned = Utilities.deepClone(cyclic);
    expect(cloned.self).toBe(cloned);
  });
  test("flattens without mutating input and preserves sparse-array semantics", () => {
    const source = [1, [2, [3]], , 4];
    expect(Utilities.flatten(source)).toEqual([1, 2, 3, 4]);
    expect(source[1]).toEqual([2, [3]]);
    expect(2 in source).toBe(false);
  });
  test("merges shallowly without mutating sources and deep-updates objects while replacing arrays", () => {
    const source = { nested: { first: 1, kept: true }, list: [1] };
    const updates = { nested: { first: 2 }, list: [2, 3] };
    const shallow = Utilities.mergeObjects<{ nested: { first: number; kept?: boolean }; list: number[] }>(source, updates);
    expect(shallow.nested).toBe(updates.nested);
    const deep = Utilities.deepUpdate(source, updates);
    expect(deep).toEqual({ nested: { first: 2, kept: true }, list: [2, 3] });
    expect(source).toEqual({ nested: { first: 1, kept: true }, list: [1] });
  });
  test("distinguishes arrays, plain object candidates, and empty values", () => {
    expect([[], {}, ""].map(value => Utilities.isEmpty(value))).toEqual([true, true, true]);
    expect([null, false, 0, [0], { a: 0 }, "x"].map(value => Utilities.isEmpty(value))).toEqual([false, false, false, false, false, false]);
    expect(Utilities.isArray([])).toBe(true);
    expect(Utilities.isArray({})).toBe(false);
    expect(Utilities.isObject({})).toBe(true);
    expect(Utilities.isObject(null)).toBe(false);
    expect(Utilities.isObject([])).toBe(false);
  });
  test("random helpers respect deterministic endpoints and UUID shape", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    expect(Utilities.randomInt(2, 4)).toBe(2);
    expect(Utilities.getRandomString(3)).toBe("AAA");
    random.mockReturnValue(0.999999);
    expect(Utilities.randomInt(2, 4)).toBe(4);
    expect(Utilities.getRandomString(2)).toBe("99");
    expect(Utilities.getRandomString(0)).toBe("");
    expect(Utilities.generateUUID()).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  });
  test("parses URLs, duplicate/empty parameters, credentials and encoded values", () => {
    const parsed = Utilities.parseURL('https://user:pass@sub.example.com:8443/path/file.txt?tag=a&tag=b&empty=&name=A%26B#part');
    if ('error' in parsed) throw new Error(parsed.error);
    expect(parsed.searchParams.tag).toEqual(["a", "b"]);
    expect(parsed.searchParams.empty).toBe("");
    expect(parsed.searchParams.name).toBe("A&B");
    expect([parsed.username, parsed.password, parsed.port, parsed.file, parsed.hash]).toEqual(["user", "pass", "8443", "file.txt", "#part"]);
    expect(parsed.meta).toMatchObject({ tld: "com", sld: "example", subdomain: "sub", queryParamCount: 4, fileExtension: "txt", isLocalhost: false });
    expect(new URL(parsed.meta.normalized).searchParams.get("name")).toBe("A&B");
  });
  test("treats reserved query names as data and retains repeated values", () => {
    const parsed = Utilities.parseURL('https://example.com/?__proto__=one&__proto__=two&constructor=value&toString=text');
    if ('error' in parsed) throw new Error(parsed.error);
    expect(parsed.searchParams.__proto__).toEqual(["one", "two"]);
    expect(parsed.searchParams.constructor).toBe("value");
    expect(parsed.searchParams.toString).toBe("text");
    expect(Object.getPrototypeOf(parsed.searchParams)).toBeNull();
  });
  test("reports malformed URLs and handles local/IP URL metadata", () => {
    expect(Utilities.parseURL("not a url")).toMatchObject({ error: "Invalid URL" });
    expect(Utilities.isValidURL("not a url")).toBe(false);
    expect(Utilities.isValidURL("https://example.com")).toBe(true);
    const localhost = Utilities.parseURL("http://localhost/");
    const ip = Utilities.parseURL("http://127.0.0.1/a/");
    if ('error' in localhost || 'error' in ip) throw new Error("fixture failed");
    expect(localhost.meta.isLocalhost).toBe(true);
    expect(ip.meta.isIPAddress).toBe(true);
    expect(ip.meta.hasTrailingSlash).toBe(true);
    expect(Utilities.getQueryParam("x", "https://example.com/?x=one&x=two")).toBe("one");
    expect(Utilities.getQueryParam("missing", "https://example.com/")).toBeNull();
  });
  test("round-trips base64 and checks email shape", () => {
    expect(Utilities.base64Decode(Utilities.base64Encode("hello\0world"))).toBe("hello\0world");
    expect(Utilities.isValidEmail("a@example.com")).toBe(true);
    expect(Utilities.isValidEmail("broken")).toBe(false);
  });
  test("device and browser helpers use the supplied native environment", () => {
    const agent = vi.spyOn(navigator, "userAgent", "get");
    for (const [ua, device, os, browser] of [
      ["iPhone Mobile Safari", "mobile", "iOS", "Safari"],
      ["iPad Tablet Safari", "tablet", "iOS", "Safari"],
      ["Windows NT Chrome Edg", "desktop", "Windows", "Edge"],
      ["Linux Firefox", "desktop", "Linux", "Firefox"],
      ["Mac OS X Chrome", "desktop", "macOS", "Chrome"],
      ["Android OPR Chrome", "mobile", "Android", "Opera"],
      ["Unknown", "desktop", "Unknown", "Unknown"],
    ]) {
      agent.mockReturnValue(ua);
      expect([Utilities.getDeviceType(), Utilities.getOS(), Utilities.getBrowser()]).toEqual([device, os, browser]);
    }
  });
  test("language, orientation, referrer, and measured task results are observable", () => {
    const language = vi.spyOn(navigator, "language", "get").mockReturnValue("de-DE");
    expect(Utilities.getCountryFromLocale()).toBe("DE");
    language.mockReturnValue("");
    expect(Utilities.getLanguage()).toBe("en-US");
    expect(Utilities.getCountryFromLocale()).toBe("US");
    expect(typeof Utilities.getTimeZone()).toBe("string");
    expect(Utilities.getReferrer()).toBeNull();
    vi.spyOn(document, "referrer", "get").mockReturnValue("https://example.com/");
    expect(Utilities.getReferrer()).toBe("https://example.com/");
    vi.stubGlobal("screen", { orientation: { type: "landscape-primary" } });
    expect([Utilities.isLandscape(), Utilities.isPortrait(), Utilities.orientation()]).toEqual([true, false, "landscape"]);
    vi.stubGlobal("screen", { orientation: { type: "portrait-primary" } });
    expect(Utilities.orientation()).toBe("portrait");
    vi.stubGlobal("screen", { orientation: { type: "custom" } });
    expect(Utilities.orientation()).toBe("custom");
    vi.spyOn(performance, "now").mockReturnValueOnce(10).mockReturnValueOnce(15);
    expect(Utilities.measureTask(() => "result")).toEqual({ time: 5, result: "result" });
  });
  test("geolocation resolves native coordinates and preserves native failures", async () => {
    const success = vi.fn((resolve: PositionCallback) => resolve({ coords: { latitude: 1, longitude: 2 } } as GeolocationPosition));
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: success } });
    await expect(Utilities.getCurrentCoordinates()).resolves.toEqual({ lat: 1, lon: 2 });
    const error = { code: 1, message: "denied" };
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: (_: PositionCallback, reject: PositionErrorCallback) => reject(error as GeolocationPositionError) } });
    await expect(Utilities.getCurrentCoordinates()).rejects.toBe(error);
    vi.stubGlobal("navigator", {});
    await expect(Utilities.getCurrentCoordinates()).rejects.toThrow("Geolocation not supported");
  });
  test("throttling at epoch zero does not treat an initialized clock as missing", () => {
    vi.useFakeTimers(); vi.setSystemTime(0);
    const callback = vi.fn();
    const throttled = Utilities.throttle(callback, 20);
    throttled("first"); throttled("last");
    expect(callback.mock.calls).toEqual([["first"]]);
    vi.advanceTimersByTime(20);
    expect(callback.mock.calls).toEqual([["first"], ["last"]]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
