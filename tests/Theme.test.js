import { describe, expect, it } from "vitest";

import {
  THEMES,
  THEME_COLORS,
  resolveTheme,
  getThemeColors,
  getSystemTheme,
} from "../src/themes/theme.js";

describe("Theme utilities", () => {
  it("should resolve auto to dark when system prefers dark", () => {
    expect(resolveTheme("auto", true)).toBe("dark");
  });

  it("should resolve auto to light when system prefers light", () => {
    expect(resolveTheme("auto", false)).toBe("light");
  });

  it("should preserve explicitly selected light theme", () => {
    expect(resolveTheme("light", true)).toBe("light");
  });

  it("should preserve explicitly selected dark theme", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("should reject unsupported themes", () => {
    expect(() => resolveTheme("blue")).toThrow(RangeError);
  });

  it("should return light theme colors", () => {
    expect(getThemeColors("light")).toEqual({
      snowflake: "#64748B",
    });
  });

  it("should return dark theme colors", () => {
    expect(getThemeColors("dark")).toEqual({
      snowflake: "#FFFFFF",
    });
  });

  it("should reject auto as a resolved theme", () => {
    expect(() => getThemeColors("auto")).toThrow(RangeError);
  });

  it("should detect the system theme", () => {
    window.matchMedia = () => ({
      matches: true,
    });

    expect(getSystemTheme()).toBe("dark");
  });

  it("should default to light when matchMedia is unavailable", () => {
    const originalMatchMedia = window.matchMedia;

    try {
      window.matchMedia = undefined;
      expect(getSystemTheme()).toBe("light");
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
