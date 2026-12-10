import { afterEach, beforeEach, expect, vi } from "vitest";

beforeEach(() => { expect.hasAssertions(); });
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});
