
import { describe, expect, it } from "vitest";

import { SnowAccumulator } from "../src/seasons/SnowAccumulator.js";

describe("SnowAccumulator", () => {
  describe("constructor", () => {
    it("initializes with default configuration", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      expect(accumulator.width).toBe(100);
      expect(accumulator.maxHeight).toBe(18);
      expect(accumulator.accumulation).toBe(0.8);
      expect(accumulator.resolution).toBe(4);
    });

    it("creates a height array based on width and resolution", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 5,
      });

      expect(accumulator.heights).toBeInstanceOf(Float32Array);
      expect(accumulator.heights.length).toBe(20);
    });

    it("rounds the height array size up for partial segments", () => {
      const accumulator = new SnowAccumulator({
        width: 101,
        resolution: 5,
      });

      expect(accumulator.heights.length).toBe(21);
    });

    it("starts with an empty snow profile", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      expect(accumulator.isEmpty).toBe(true);
      expect(accumulator.maxDepth).toBe(0);
      expect(accumulator.getProfile()).toEqual(
        Array(25).fill(0),
      );
    });

    it("rejects invalid width", () => {
      for (const width of [0, -1, NaN, Infinity, -Infinity]) {
        expect(
          () => new SnowAccumulator({ width }),
        ).toThrow(RangeError);
      }
    });

    it("rejects invalid maxHeight", () => {
      for (const maxHeight of [0, -1, NaN, Infinity]) {
        expect(
          () => new SnowAccumulator({
            width: 100,
            maxHeight,
          }),
        ).toThrow(RangeError);
      }
    });

    it("rejects accumulation outside the range 0 to 1", () => {
      for (const accumulation of [-0.1, 1.1, NaN, Infinity]) {
        expect(
          () => new SnowAccumulator({
            width: 100,
            accumulation,
          }),
        ).toThrow(RangeError);
      }
    });

    it("accepts accumulation values at both boundaries", () => {
      expect(
        () => new SnowAccumulator({
          width: 100,
          accumulation: 0,
        }),
      ).not.toThrow();

      expect(
        () => new SnowAccumulator({
          width: 100,
          accumulation: 1,
        }),
      ).not.toThrow();
    });

    it("rejects invalid resolution", () => {
      for (const resolution of [0, -1, NaN, Infinity]) {
        expect(
          () => new SnowAccumulator({
            width: 100,
            resolution,
          }),
        ).toThrow(RangeError);
      }
    });
  });

  describe("addSnow", () => {
    it("adds snow to the profile", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      expect(accumulator.addSnow(50, 4)).toBe(true);
      expect(accumulator.isEmpty).toBe(false);
      expect(accumulator.maxDepth).toBeGreaterThan(0);
    });

    it("distributes snow across neighbouring segments", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);

      const profile = accumulator.getProfile();

      expect(profile[4]).toBeCloseTo(1);
      expect(profile[5]).toBeCloseTo(2);
      expect(profile[6]).toBeCloseTo(1);
    });

    it("redistributes snow at the left boundary", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(0, 4);

      const profile = accumulator.getProfile();

      expect(profile[0]).toBeCloseTo(8 / 3);
      expect(profile[1]).toBeCloseTo(4 / 3);
      expect(profile[2]).toBe(0);
    });

    it("redistributes snow at the right boundary", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(99, 4);

      const profile = accumulator.getProfile();

      expect(profile[8]).toBeCloseTo(4 / 3);
      expect(profile[9]).toBeCloseTo(8 / 3);
    });

    it("applies the accumulation factor", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 0.5,
      });

      accumulator.addSnow(50, 4);

      expect(accumulator.getProfile()[5]).toBeCloseTo(1);
      expect(accumulator.getProfile()[4]).toBeCloseTo(0.5);
      expect(accumulator.getProfile()[6]).toBeCloseTo(0.5);
    });

    it("does not exceed maxHeight", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
        maxHeight: 3,
      });

      accumulator.addSnow(50, 100);
      accumulator.addSnow(50, 100);

      for (const height of accumulator.getProfile()) {
        expect(height).toBeLessThanOrEqual(3);
      }

      expect(accumulator.maxDepth).toBe(3);
    });

    it("returns false for coordinates outside the canvas", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      expect(accumulator.addSnow(-1)).toBe(false);
      expect(accumulator.addSnow(100)).toBe(false);
    });

    it("returns false when the amount is zero", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      expect(accumulator.addSnow(50, 0)).toBe(false);
      expect(accumulator.isEmpty).toBe(true);
    });

    it("accepts snow at the leftmost valid coordinate", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      expect(accumulator.addSnow(0)).toBe(true);
    });

    it("accepts snow just before the right boundary", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      expect(accumulator.addSnow(99.99)).toBe(true);
    });

    it("rejects non-finite x coordinates", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      for (const x of [NaN, Infinity, -Infinity]) {
        expect(() => accumulator.addSnow(x)).toThrow(TypeError);
      }
    });

    it("rejects invalid snow amounts", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      for (const amount of [-1, NaN, Infinity, -Infinity]) {
        expect(() => accumulator.addSnow(50, amount)).toThrow(
          RangeError,
        );
      }
    });

    it("does not modify the profile when snow is outside the canvas", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      accumulator.addSnow(50, 2);

      const previousProfile = accumulator.getProfile();

      accumulator.addSnow(-10, 5);
      accumulator.addSnow(100, 5);

      expect(accumulator.getProfile()).toEqual(previousProfile);
    });
  });

  describe("melt", () => {
    it("reduces snow height over time", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);

      const initialDepth = accumulator.maxDepth;

      accumulator.melt(0.5, 1);

      expect(accumulator.maxDepth).toBeLessThan(initialDepth);
    });

    it("uses the configured melting rate", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);
      accumulator.melt(1, 0.5);

      expect(accumulator.getProfile()[5]).toBeCloseTo(1.5);
    });

    it("does not allow snow heights to become negative", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 1);
      accumulator.melt(100, 10);

      expect(accumulator.maxDepth).toBe(0);
      expect(accumulator.isEmpty).toBe(true);
    });

    it("does not change the profile when deltaTime is zero", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);

      const previousProfile = accumulator.getProfile();

      accumulator.melt(0, 1);

      expect(accumulator.getProfile()).toEqual(previousProfile);
    });

    it("does not melt snow when rate is zero", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);

      const previousProfile = accumulator.getProfile();

      accumulator.melt(10, 0);

      expect(accumulator.getProfile()).toEqual(previousProfile);
    });

    it("rejects invalid deltaTime", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      for (const deltaTime of [-1, NaN, Infinity, -Infinity]) {
        expect(() => accumulator.melt(deltaTime)).toThrow(
          RangeError,
        );
      }
    });

    it("rejects invalid melting rate", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      for (const rate of [-1, NaN, Infinity, -Infinity]) {
        expect(() => accumulator.melt(1, rate)).toThrow(
          RangeError,
        );
      }
    });
  });

  describe("resize", () => {
    it("updates the width and height array length", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
      });

      accumulator.resize(200);

      expect(accumulator.width).toBe(200);
      expect(accumulator.heights.length).toBe(20);
    });

    it("preserves the existing snow profile when resizing", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);

      const previousDepth = accumulator.maxDepth;

      accumulator.resize(100);

      expect(accumulator.maxDepth).toBe(previousDepth);
    });

    it("interpolates the existing profile when resizing", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);

      const previousDepth = accumulator.maxDepth;

      accumulator.resize(200);

      expect(accumulator.width).toBe(200);
      expect(accumulator.heights.length).toBe(20);
      expect(accumulator.maxDepth).toBeGreaterThan(0);
      expect(accumulator.maxDepth).toBeLessThanOrEqual(
        previousDepth,
      );
    });

    it("handles shrinking the canvas", () => {
      const accumulator = new SnowAccumulator({
        width: 200,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);
      accumulator.addSnow(150, 4);

      accumulator.resize(100);

      expect(accumulator.width).toBe(100);
      expect(accumulator.heights.length).toBe(10);
    });

    it("does nothing when the width is unchanged", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
      });

      const previousHeights = accumulator.heights;

      accumulator.resize(100);

      expect(accumulator.heights).toBe(previousHeights);
    });

    it("rejects invalid resize widths", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      for (const width of [0, -1, NaN, Infinity]) {
        expect(() => accumulator.resize(width)).toThrow(
          RangeError,
        );
      }
    });
  });

  describe("clear", () => {
    it("removes all accumulated snow", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 10);

      expect(accumulator.isEmpty).toBe(false);

      accumulator.clear();

      expect(accumulator.isEmpty).toBe(true);
      expect(accumulator.maxDepth).toBe(0);
      expect(accumulator.getProfile()).toEqual(
        Array(10).fill(0),
      );
    });

    it("preserves the existing profile array", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
      });

      const previousHeights = accumulator.heights;

      accumulator.addSnow(50, 5);
      accumulator.clear();

      expect(accumulator.heights).toBe(previousHeights);
    });
  });

  describe("getHeightAt", () => {
    it("returns the height of the corresponding segment", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);

      expect(accumulator.getHeightAt(50)).toBeCloseTo(2);
      expect(accumulator.getHeightAt(45)).toBeCloseTo(1);
    });

    it("returns zero for coordinates outside the canvas", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      expect(accumulator.getHeightAt(-1)).toBe(0);
      expect(accumulator.getHeightAt(100)).toBe(0);
    });

    it("returns zero for non-finite coordinates", () => {
      const accumulator = new SnowAccumulator({ width: 100 });

      expect(accumulator.getHeightAt(NaN)).toBe(0);
      expect(accumulator.getHeightAt(Infinity)).toBe(0);
      expect(accumulator.getHeightAt(-Infinity)).toBe(0);
    });
  });

  describe("getProfile", () => {
    it("returns a regular array containing the height profile", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(50, 4);

      const profile = accumulator.getProfile();

      expect(Array.isArray(profile)).toBe(true);
      expect(profile).toHaveLength(10);
      expect(profile[5]).toBeCloseTo(2);
    });

    it("returns a copy rather than the internal height array", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
      });

      const profile = accumulator.getProfile();

      profile[0] = 100;

      expect(accumulator.heights[0]).toBe(0);
    });
  });

  describe("computed properties", () => {
    it("reports whether the accumulator is empty", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      expect(accumulator.isEmpty).toBe(true);

      accumulator.addSnow(50, 4);

      expect(accumulator.isEmpty).toBe(false);

      accumulator.clear();

      expect(accumulator.isEmpty).toBe(true);
    });

    it("returns the maximum snow depth", () => {
      const accumulator = new SnowAccumulator({
        width: 100,
        resolution: 10,
        accumulation: 1,
      });

      accumulator.addSnow(20, 4);
      accumulator.addSnow(50, 8);

      expect(accumulator.maxDepth).toBeCloseTo(4);
    });
  });
});
