import { describe, expect, it } from "vitest";
import { isIOS, isPlainReturn } from "./iosReturn";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";

describe("isIOS", () => {
  it("is true for an iPhone, including a Home Screen web app", () => {
    expect(isIOS({ vendor: "Apple Computer, Inc.", userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
  });
  it("is true for an iPad that reports itself as a Mac", () => {
    expect(isIOS({ vendor: "Apple Computer, Inc.", userAgent: MAC, maxTouchPoints: 5 })).toBe(true);
  });
  it("is false for desktop Safari, Android and no navigator", () => {
    expect(isIOS({ vendor: "Apple Computer, Inc.", userAgent: MAC, maxTouchPoints: 0 })).toBe(false);
    expect(isIOS({ vendor: "Google Inc.", userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false);
    expect(isIOS(null)).toBe(false);
  });
});

describe("isPlainReturn", () => {
  const key = (over = {}) => ({ keyCode: 13, isComposing: false, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...over });
  it("takes a bare Return", () => {
    expect(isPlainReturn(key())).toBe(true);
  });
  it("leaves Shift+Return (a line break), modified Returns, IME composition and other keys alone", () => {
    expect(isPlainReturn(key({ shiftKey: true }))).toBe(false);
    expect(isPlainReturn(key({ metaKey: true }))).toBe(false);
    expect(isPlainReturn(key({ isComposing: true }))).toBe(false);
    expect(isPlainReturn(key({ keyCode: 229 }))).toBe(false);
    expect(isPlainReturn(key({ keyCode: 8 }))).toBe(false);
  });
});
