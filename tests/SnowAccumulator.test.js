
import { describe, it, expect, beforeEach } from "vitest";
import { SnowAccumulator } from "../src/seasons/SnowAccumulator.js";

describe("SnowAccumulator", () => {
  let accumulator;

  beforeEach(() => {
    accumulator = new SnowAccumulator({
      width: 100,
      maxHeight: 20,
      accumulation: 1,
      resolution: 10,
    });
  });

  it("creates an empty snow profile", () => {
    expect(accumulator.isEmpty).toBe(true);
    expect(accumulator.maxDepth).toBe(0);
  });

  it("validates constructor options", () => {
    expect(() => new SnowAccumulator({ width: 0 }))
      .toThrow();

    expect(() => new SnowAccumulator({
      width: 100,
      accumulation: 2,
    })).toThrow();

    expect(() => new SnowAccumulator({
      width: 100,
      resolution: 0,
    })).toThrow();
  });

  it("adds snow at a valid position", () => {
    expect(accumulator.addSnow(50, 4)).toBe(true);
    expect(accumulator.isEmpty).toBe(false);
    expect(accumulator.maxDepth).toBeGreaterThan(0);
  });

  it("rejects snow outside surface boundaries", () => {
    expect(accumulator.addSnow(-1, 4)).toBe(false);
    expect(accumulator.addSnow(100, 4)).toBe(false);
    expect(accumulator.isEmpty).toBe(true);
  });

  it("distributes snow across neighboring segments", () => {
    accumulator.addSnow(50, 4);

    const profile = accumulator.getProfile();

    expect(profile[4]).toBeGreaterThan(0);
    expect(profile[5]).toBeGreaterThan(0);
    expect(profile[6]).toBeGreaterThan(0);
  });

  it("does not exceed maximum snow depth", () => {
    for (let i = 0; i < 100; i++) {
      accumulator.addSnow(50, 10);
    }

    expect(accumulator.maxDepth).toBeLessThanOrEqual(20);
  });

  it("applies accumulation intensity", () => {
    const low = new SnowAccumulator({
      width: 100,
      accumulation: 0.25,
      resolution: 10,
    });

    const high = new SnowAccumulator({
      width: 100,
      accumulation: 1,
      resolution: 10,
    });

    low.addSnow(50, 4);
    high.addSnow(50, 4);

    expect(high.maxDepth).toBeGreaterThan(low.maxDepth);
  });

  it("melts snow over time", () => {
    accumulator.addSnow(50, 10);

    const previousDepth = accumulator.maxDepth;

    accumulator.melt(1, 1);

    expect(accumulator.maxDepth).toBeLessThan(previousDepth);
  });

  it("never allows melting below zero", () => {
    accumulator.addSnow(50, 1);
    accumulator.melt(100, 10);

    expect(accumulator.isEmpty).toBe(true);
  });

  it("validates melting parameters", () => {
    expect(() => accumulator.melt(-1)).toThrow();
    expect(() => accumulator.melt(1, -1)).toThrow();
  });

  it("preserves the snow profile when resized", () => {
    accumulator.addSnow(50, 10);

    accumulator.resize(200);

    expect(accumulator.width).toBe(200);
    expect(accumulator.maxDepth).toBeGreaterThan(0);
  });

  it("clears accumulated snow", () => {
    accumulator.addSnow(50, 10);
    accumulator.clear();

    expect(accumulator.isEmpty).toBe(true);
  });

  it("returns zero outside the surface", () => {
    accumulator.addSnow(50, 10);

    expect(accumulator.getHeightAt(-1)).toBe(0);
    expect(accumulator.getHeightAt(100)).toBe(0);
  });

  it("returns a copy of the profile", () => {
    const profile = accumulator.getProfile();
    profile[0] = 100;

    expect(accumulator.getProfile()[0]).toBe(0);
  });
});
