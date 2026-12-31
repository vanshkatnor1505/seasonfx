
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  AutumnAccumulator,
} from "../src/seasons/AutumnAccumulator.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function createAccumulator(overrides = {}) {
  return new AutumnAccumulator({
    width: 200,
    ...overrides,
  });
}

function addLeaf(accumulator, overrides = {}) {
  return accumulator.addLeaf({
    x: 80,
    size: 10,
    ...overrides,
  });
}

// --------------------------------------------------
// CONSTRUCTOR
// --------------------------------------------------

describe("AutumnAccumulator constructor", () => {
  it("should initialize with default configuration", () => {
    const accumulator = createAccumulator();

    expect(accumulator.width).toBe(200);
    expect(accumulator.maxLeaves).toBe(100);
    expect(accumulator.maxDepth).toBe(38);
    expect(accumulator.accumulation).toBe(0.8);
    expect(accumulator.resolution).toBe(8);
    expect(accumulator.leaves).toEqual([]);
    expect(accumulator.leafCount).toBe(0);
    expect(accumulator.isEmpty).toBe(true);
    expect(accumulator.currentDepth).toBe(0);
  });

  it("should apply custom configuration", () => {
    const accumulator = createAccumulator({
      width: 300,
      maxLeaves: 50,
      maxDepth: 25,
      accumulation: 0.5,
      resolution: 10,
    });

    expect(accumulator.width).toBe(300);
    expect(accumulator.maxLeaves).toBe(50);
    expect(accumulator.maxDepth).toBe(25);
    expect(accumulator.accumulation).toBe(0.5);
    expect(accumulator.resolution).toBe(10);
  });

  it("should calculate the number of columns using ceiling", () => {
    const accumulator = createAccumulator({
      width: 101,
      resolution: 10,
    });

    expect(accumulator.columns).toBe(11);
    expect(accumulator.depths).toBeInstanceOf(Float32Array);
    expect(accumulator.depths.length).toBe(11);
  });

  it.each([
    0,
    -1,
    NaN,
    Infinity,
    -Infinity,
    undefined,
  ])("should reject invalid width: %s", (width) => {
    expect(() => createAccumulator({ width })).toThrow(RangeError);
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
  ])("should reject invalid maxLeaves: %s", (maxLeaves) => {
    expect(() =>
      createAccumulator({ maxLeaves })
    ).toThrow(RangeError);
  });

  it.each([
    0,
    -1,
    NaN,
    Infinity,
  ])("should reject invalid maxDepth: %s", (maxDepth) => {
    expect(() =>
      createAccumulator({ maxDepth })
    ).toThrow(RangeError);
  });

  it.each([
    -0.1,
    1.1,
    NaN,
    Infinity,
  ])("should reject invalid accumulation: %s", (accumulation) => {
    expect(() =>
      createAccumulator({ accumulation })
    ).toThrow(RangeError);
  });

  it.each([
    0,
    -1,
    NaN,
    Infinity,
  ])("should reject invalid resolution: %s", (resolution) => {
    expect(() =>
      createAccumulator({ resolution })
    ).toThrow(RangeError);
  });

  it("should reject a non-function random source", () => {
    expect(() =>
      createAccumulator({ random: 123 })
    ).toThrow(TypeError);
  });
});

// --------------------------------------------------
// COLUMN AND DEPTH
// --------------------------------------------------

describe("AutumnAccumulator column and depth", () => {
  let accumulator;

  beforeEach(() => {
    accumulator = createAccumulator({
      width: 100,
      resolution: 10,
    });
  });

  it("should calculate the correct column", () => {
    expect(accumulator.getColumn(0)).toBe(0);
    expect(accumulator.getColumn(9)).toBe(0);
    expect(accumulator.getColumn(10)).toBe(1);
    expect(accumulator.getColumn(25)).toBe(2);
  });

  it("should clamp columns below the canvas", () => {
    expect(accumulator.getColumn(-20)).toBe(0);
  });

  it("should clamp columns beyond the canvas", () => {
    expect(accumulator.getColumn(500)).toBe(
      accumulator.columns - 1
    );
  });

  it("should return zero depth for empty columns", () => {
    expect(accumulator.getDepthAt(20)).toBe(0);
  });

  it("should return zero depth for invalid or out-of-range positions", () => {
    expect(accumulator.getDepthAt(-1)).toBe(0);
    expect(accumulator.getDepthAt(100)).toBe(0);
    expect(accumulator.getDepthAt(NaN)).toBe(0);
    expect(accumulator.getDepthAt(Infinity)).toBe(0);
  });

  it("should return the stored depth for a valid position", () => {
    accumulator.depths[2] = 12;

    expect(accumulator.getDepthAt(25)).toBe(12);
  });
});

// --------------------------------------------------
// ADD LEAF
// --------------------------------------------------

describe("AutumnAccumulator addLeaf", () => {
  it("should add a leaf and return its data", () => {
    const accumulator = createAccumulator({
      random: () => 0.5,
    });

    const leaf = addLeaf(accumulator);

    expect(leaf).toMatchObject({
      x: 80,
      y: 0,
      size: 10,
      rotation: 0,
      color: "#D97706",
      leafType: "classic",
      opacity: 1,
      settled: true,
      id: 1,
    });

    expect(accumulator.leafCount).toBe(1);
    expect(accumulator.isEmpty).toBe(false);
  });

  it("should generate incrementing leaf IDs", () => {
    const accumulator = createAccumulator({
      random: () => 0.5,
    });

    const first = addLeaf(accumulator);
    const second = addLeaf(accumulator);

    expect(first.id).toBe(1);
    expect(second.id).toBe(2);
  });

  it("should apply custom leaf properties", () => {
    const accumulator = createAccumulator({
      random: () => 0.5,
    });

    const leaf = addLeaf(accumulator, {
      x: 120,
      size: 14,
      rotation: 1.2,
      color: "#EA580C",
      leafType: "maple",
      opacity: 0.6,
    });

    expect(leaf).toMatchObject({
      x: 120,
      size: 14,
      rotation: 1.2,
      color: "#EA580C",
      leafType: "maple",
      opacity: 0.6,
    });
  });

  it("should apply horizontal random variation", () => {
    const accumulator = createAccumulator({
      random: () => 1,
    });

    const leaf = addLeaf(accumulator, { x: 50, size: 10 });

    expect(leaf.x).toBeCloseTo(53.5);
  });

  it("should clamp the generated horizontal position", () => {
    const accumulator = createAccumulator({
      width: 100,
      random: () => 1,
    });

    const leaf = addLeaf(accumulator, {
      x: 99.9,
      size: 10,
    });

    expect(leaf.x).toBeCloseTo(99.999);
  });

  it("should apply depth variation", () => {
    const accumulator = createAccumulator({
      random: () => 1,
    });

    const first = addLeaf(accumulator);
    const second = addLeaf(accumulator);

    expect(first.y).toBeCloseTo(2.25);
    expect(second.y).toBeGreaterThan(first.y);
  });

  it("should apply rotation variation", () => {
    const accumulator = createAccumulator({
      random: () => 1,
    });

    const leaf = addLeaf(accumulator, {
      rotation: 1,
    });

    expect(leaf.rotation).toBeCloseTo(1.175);
  });

  it("should update depth contributions after adding a leaf", () => {
    const accumulator = createAccumulator({
      random: () => 0.5,
    });

    addLeaf(accumulator, { x: 40, size: 10 });

    expect(accumulator.currentDepth).toBeGreaterThan(0);
    expect(accumulator.getDepthAt(40)).toBeGreaterThan(0);
  });

  it("should return a copy of the added leaf", () => {
    const accumulator = createAccumulator({
      random: () => 0.5,
    });

    const leaf = addLeaf(accumulator);
    leaf.x = 999;

    expect(accumulator.leaves[0].x).toBe(80);
  });

  it("should reject non-finite x values", () => {
    const accumulator = createAccumulator();

    expect(() => accumulator.addLeaf({ x: NaN })).toThrow(TypeError);
    expect(() => accumulator.addLeaf({ x: Infinity })).toThrow(TypeError);
  });

  it.each([0, -1, NaN, Infinity])(
    "should reject invalid size: %s",
    (size) => {
      const accumulator = createAccumulator();

      expect(() =>
        accumulator.addLeaf({ x: 20, size })
      ).toThrow(RangeError);
    }
  );

  it.each([NaN, Infinity])(
    "should reject invalid rotation: %s",
    (rotation) => {
      const accumulator = createAccumulator();

      expect(() =>
        accumulator.addLeaf({ x: 20, rotation })
      ).toThrow(TypeError);
    }
  );

  it.each(["", "   ", null, 123])(
    "should reject invalid color: %s",
    (color) => {
      const accumulator = createAccumulator();

      expect(() =>
        accumulator.addLeaf({ x: 20, color })
      ).toThrow(TypeError);
    }
  );

  it.each(["", "   ", null, 123])(
    "should reject invalid leaf type: %s",
    (leafType) => {
      const accumulator = createAccumulator();

      expect(() =>
        accumulator.addLeaf({ x: 20, leafType })
      ).toThrow(TypeError);
    }
  );

  it.each([-0.1, 1.1, NaN, Infinity])(
    "should reject invalid opacity: %s",
    (opacity) => {
      const accumulator = createAccumulator();

      expect(() =>
        accumulator.addLeaf({ x: 20, opacity })
      ).toThrow(RangeError);
    }
  );

  it("should return false for positions outside the width", () => {
    const accumulator = createAccumulator();

    expect(accumulator.addLeaf({ x: -1 })).toBe(false);
    expect(accumulator.addLeaf({ x: 200 })).toBe(false);
    expect(accumulator.leafCount).toBe(0);
  });

  it("should return false when accumulation is zero", () => {
    const accumulator = createAccumulator({
      accumulation: 0,
    });

    expect(addLeaf(accumulator)).toBe(false);
    expect(accumulator.isEmpty).toBe(true);
  });

  it("should enforce the maximum leaf count", () => {
    const accumulator = createAccumulator({
      maxLeaves: 2,
      random: () => 0.5,
    });

    expect(addLeaf(accumulator)).not.toBe(false);
    expect(addLeaf(accumulator)).not.toBe(false);
    expect(addLeaf(accumulator)).toBe(false);

    expect(accumulator.leafCount).toBe(2);
  });

  it("should reject leaves when the target column has reached maximum depth", () => {
    const accumulator = createAccumulator({
      width: 100,
      resolution: 10,
      maxDepth: 1,
      random: () => 0.5,
    });

    addLeaf(accumulator, { x: 50, size: 10 });

    expect(accumulator.getDepthAt(50)).toBe(1);

    expect(
      accumulator.addLeaf({ x: 50, size: 10 })
    ).toBe(false);
  });
});

// --------------------------------------------------
// DEPTH CONTRIBUTION
// --------------------------------------------------

describe("AutumnAccumulator depth contribution", () => {
  it("should spread depth contribution across neighbouring columns", () => {
    const accumulator = createAccumulator({
      width: 100,
      resolution: 10,
      accumulation: 1,
      random: () => 0.5,
    });

    addLeaf(accumulator, {
      x: 50,
      size: 20,
    });

    expect(accumulator.depths[5]).toBeGreaterThan(0);
    expect(accumulator.depths[4]).toBeGreaterThan(0);
    expect(accumulator.depths[6]).toBeGreaterThan(0);
  });

  it("should respect the maximum depth", () => {
    const accumulator = createAccumulator({
      width: 100,
      resolution: 10,
      maxDepth: 2,
      accumulation: 1,
      random: () => 0.5,
    });

    addLeaf(accumulator, {
      x: 50,
      size: 20,
    });

    expect(accumulator.currentDepth).toBeLessThanOrEqual(2);
  });

  it("should not contribute depth when accumulation is zero", () => {
    const accumulator = createAccumulator({
      accumulation: 0,
    });

    accumulator.updateDepthContribution(5, 10);

    expect(accumulator.currentDepth).toBe(0);
  });
});

// --------------------------------------------------
// REMOVE LEAF
// --------------------------------------------------

describe("AutumnAccumulator removeLeaf", () => {
  let accumulator;

  beforeEach(() => {
    accumulator = createAccumulator({
      random: () => 0.5,
    });
  });

  it("should remove an existing leaf", () => {
    const leaf = addLeaf(accumulator);

    const removed = accumulator.removeLeaf(leaf.id);

    expect(removed.id).toBe(leaf.id);
    expect(accumulator.leafCount).toBe(0);
    expect(accumulator.isEmpty).toBe(true);
  });

  it("should return a copy of the removed leaf", () => {
    const leaf = addLeaf(accumulator);

    const removed = accumulator.removeLeaf(leaf.id);
    removed.x = 999;

    expect(accumulator.leaves).toHaveLength(0);
    expect(removed.x).toBe(999);
  });

  it("should return null for an unknown ID", () => {
    addLeaf(accumulator);

    expect(accumulator.removeLeaf(999)).toBeNull();
    expect(accumulator.leafCount).toBe(1);
  });

  it("should rebuild depth after removing a leaf", () => {
    const leaf = addLeaf(accumulator, {
      x: 80,
      size: 10,
    });

    expect(accumulator.currentDepth).toBeGreaterThan(0);

    accumulator.removeLeaf(leaf.id);

    expect(accumulator.currentDepth).toBe(0);
  });
});

// --------------------------------------------------
// SCATTER
// --------------------------------------------------

describe("AutumnAccumulator scatter", () => {
  let accumulator;

  beforeEach(() => {
    accumulator = createAccumulator({
      width: 200,
      random: () => 0.5,
    });

    addLeaf(accumulator, { x: 50 });
    addLeaf(accumulator, { x: 100 });
    addLeaf(accumulator, { x: 150 });
  });

  it("should return scattered leaves within the influence radius", () => {
    const scattered = accumulator.scatter({
      x: 100,
      radius: 60,
      random: () => 0,
    });

    expect(scattered.length).toBeGreaterThan(0);
    expect(scattered.length).toBeLessThanOrEqual(3);
  });

  it("should mark scattered leaves as unsettled", () => {
    const scattered = accumulator.scatter({
      x: 100,
      radius: 100,
      random: () => 0,
    });

    expect(scattered.every((leaf) => leaf.settled === false)).toBe(true);
  });

  it("should assign velocity, rotation speed, and age", () => {
    const scattered = accumulator.scatter({
      x: 100,
      radius: 100,
      random: () => 0.5,
    });

    expect(scattered.length).toBeGreaterThan(0);

    for (const leaf of scattered) {
      expect(leaf).toHaveProperty("vx");
      expect(leaf).toHaveProperty("vy");
      expect(leaf).toHaveProperty("rotationSpeed");
      expect(leaf.age).toBe(0);
    }
  });

  it("should preserve the direction away from the scatter point", () => {
    const scattered = accumulator.scatter({
      x: 100,
      radius: 100,
      random: () => 0.5,
    });

    const leftLeaf = scattered.find((leaf) => leaf.x < 100);
    const rightLeaf = scattered.find((leaf) => leaf.x >= 100);

    expect(leftLeaf.vx).toBeLessThan(0);
    expect(rightLeaf.vx).toBeGreaterThan(0);
  });

  it("should not scatter leaves outside the radius", () => {
    const scattered = accumulator.scatter({
      x: 100,
      radius: 10,
      random: () => 0,
    });

    expect(scattered).toHaveLength(1);
    expect(scattered[0].x).toBe(100);
    expect(accumulator.leafCount).toBe(2);
  });

  it("should preserve leaves that fail the scatter probability check", () => {
    const scattered = accumulator.scatter({
      x: 100,
      radius: 100,
      strength: 0.1,
      random: () => 0.99,
    });

    expect(scattered).toHaveLength(0);
    expect(accumulator.leafCount).toBe(3);
  });

  it("should remove successfully scattered leaves from accumulation", () => {
    const scattered = accumulator.scatter({
      x: 100,
      radius: 100,
      random: () => 0,
    });

    expect(scattered.length).toBeGreaterThan(0);
    expect(accumulator.leafCount).toBe(0);
  });

  it("should return an empty array when strength is zero", () => {
    const scattered = accumulator.scatter({
      x: 100,
      strength: 0,
    });

    expect(scattered).toEqual([]);
    expect(accumulator.leafCount).toBe(3);
  });

  it("should return an empty array when no leaves exist", () => {
    accumulator.clear();

    expect(
      accumulator.scatter({ x: 100 })
    ).toEqual([]);
  });

  it("should reject invalid scatter position", () => {
    expect(() =>
      accumulator.scatter({ x: NaN })
    ).toThrow(TypeError);
  });

  it.each([0, -1, NaN, Infinity])(
    "should reject invalid radius: %s",
    (radius) => {
      expect(() =>
        accumulator.scatter({ x: 100, radius })
      ).toThrow(RangeError);
    }
  );

  it.each([-1, NaN, Infinity])(
    "should reject invalid strength: %s",
    (strength) => {
      expect(() =>
        accumulator.scatter({ x: 100, strength })
      ).toThrow(RangeError);
    }
  );

  it("should reject a non-function random source", () => {
    expect(() =>
      accumulator.scatter({
        x: 100,
        random: 123,
      })
    ).toThrow(TypeError);
  });

  it("should rebuild depth after scattering leaves", () => {
    accumulator.scatter({
      x: 100,
      radius: 100,
      random: () => 0,
    });

    expect(accumulator.currentDepth).toBe(0);
  });
});

// --------------------------------------------------
// RESIZE
// --------------------------------------------------

describe("AutumnAccumulator resize", () => {
  it("should update width and column count", () => {
    const accumulator = createAccumulator({
      width: 100,
      resolution: 10,
    });

    accumulator.resize(200);

    expect(accumulator.width).toBe(200);
    expect(accumulator.columns).toBe(20);
    expect(accumulator.depths.length).toBe(20);
  });

  it("should scale existing leaf positions proportionally", () => {
    const accumulator = createAccumulator({
      width: 100,
      random: () => 0.5,
    });

    addLeaf(accumulator, { x: 25 });
    addLeaf(accumulator, { x: 75 });

    accumulator.resize(200);

    expect(accumulator.leaves[0].x).toBe(50);
    expect(accumulator.leaves[1].x).toBe(150);
  });

  it("should preserve leaf properties when resizing", () => {
    const accumulator = createAccumulator({
      width: 100,
      random: () => 0.5,
    });

    addLeaf(accumulator, {
      x: 25,
      size: 12,
      color: "#EA580C",
      leafType: "oak",
    });

    accumulator.resize(200);

    expect(accumulator.leaves[0]).toMatchObject({
      x: 50,
      size: 12,
      color: "#EA580C",
      leafType: "oak",
      settled: true,
    });
  });

  it("should rebuild depth after resizing", () => {
    const accumulator = createAccumulator({
      width: 100,
      random: () => 0.5,
    });

    addLeaf(accumulator, { x: 50 });

    accumulator.resize(200);

    expect(accumulator.currentDepth).toBeGreaterThan(0);
    expect(accumulator.getDepthAt(100)).toBeGreaterThan(0);
  });

  it("should do nothing when width is unchanged", () => {
    const accumulator = createAccumulator({
      width: 100,
    });

    const originalDepths = accumulator.depths;
    accumulator.resize(100);

    expect(accumulator.depths).toBe(originalDepths);
  });

  it.each([0, -1, NaN, Infinity])(
    "should reject invalid resize width: %s",
    (width) => {
      const accumulator = createAccumulator();

      expect(() => accumulator.resize(width)).toThrow(RangeError);
    }
  );
});

// --------------------------------------------------
// ACCUMULATION SETTINGS
// --------------------------------------------------

describe("AutumnAccumulator setAccumulation", () => {
  it("should update the accumulation value", () => {
    const accumulator = createAccumulator({
      random: () => 0.5,
    });

    addLeaf(accumulator);

    accumulator.setAccumulation(0.3);

    expect(accumulator.accumulation).toBe(0.3);
  });

  it("should rebuild depth using the new accumulation value", () => {
    const accumulator = createAccumulator({
      accumulation: 1,
      random: () => 0.5,
    });

    addLeaf(accumulator);

    const originalDepth = accumulator.currentDepth;

    accumulator.setAccumulation(0.5);

    expect(accumulator.currentDepth).toBeCloseTo(
      originalDepth * 0.5
    );
  });

  it("should support zero accumulation", () => {
    const accumulator = createAccumulator({
      random: () => 0.5,
    });

    addLeaf(accumulator);

    accumulator.setAccumulation(0);

    expect(accumulator.accumulation).toBe(0);
    expect(accumulator.currentDepth).toBe(0);
  });

  it("should reject values outside the supported range", () => {
    const accumulator = createAccumulator();

    expect(() => accumulator.setAccumulation(-0.1)).toThrow(RangeError);
    expect(() => accumulator.setAccumulation(1.1)).toThrow(RangeError);
    expect(() => accumulator.setAccumulation(NaN)).toThrow(RangeError);
    expect(() => accumulator.setAccumulation(Infinity)).toThrow(RangeError);
  });
});

// --------------------------------------------------
// CLEAR AND GETTERS
// --------------------------------------------------

describe("AutumnAccumulator clear and getters", () => {
  let accumulator;

  beforeEach(() => {
    accumulator = createAccumulator({
      random: () => 0.5,
    });
  });

  it("should clear all accumulated leaves", () => {
    addLeaf(accumulator);
    addLeaf(accumulator);

    accumulator.clear();

    expect(accumulator.leaves).toEqual([]);
    expect(accumulator.leafCount).toBe(0);
    expect(accumulator.isEmpty).toBe(true);
  });

  it("should reset depth values when cleared", () => {
    addLeaf(accumulator);

    accumulator.clear();

    expect(accumulator.currentDepth).toBe(0);
    expect(Array.from(accumulator.depths).every((value) => value === 0)).toBe(true);
  });

  it("should return independent copies of leaves", () => {
    addLeaf(accumulator);

    const leaves = accumulator.getLeaves();

    leaves[0].x = 999;
    leaves.push({ id: 999 });

    expect(accumulator.leafCount).toBe(1);
    expect(accumulator.leaves[0].x).toBe(80);
  });

  it("should keep the next leaf ID increasing after clear", () => {
    const first = addLeaf(accumulator);

    accumulator.clear();

    const second = addLeaf(accumulator);

    expect(second.id).toBe(first.id + 1);
  });

  it("should report the maximum depth across all columns", () => {
    accumulator.depths[1] = 5;
    accumulator.depths[3] = 12;
    accumulator.depths[5] = 8;

    expect(accumulator.currentDepth).toBe(12);
  });
});
