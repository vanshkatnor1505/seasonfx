
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  AUTUMN_COLORS,
  AUTUMN_LEAF_TYPES,
  createAutumnLeaf,
  drawAutumnLeaf,
} from "../src/seasons/autumn.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function createRandomSequence(values) {
  let index = 0;

  return vi.fn(() => {
    const value = values[index % values.length];
    index += 1;
    return value;
  });
}

function createCanvasContext() {
  const gradient = {
    addColorStop: vi.fn(),
  };

  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),

    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),

    fill: vi.fn(),
    stroke: vi.fn(),

    createLinearGradient: vi.fn(() => gradient),

    gradient,

    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineJoin: "",
    lineCap: "",
  };
}

function createLeaf(overrides = {}) {
  return {
    x: 100,
    y: 150,
    size: 12,
    opacity: 0.8,
    rotation: 0.5,
    color: "#D97706",
    leafType: "maple",
    ...overrides,
  };
}

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

describe("Autumn constants", () => {
  it("should expose the expected autumn color palette", () => {
    expect(AUTUMN_COLORS).toEqual([
      "#D97706",
      "#EA580C",
      "#DC2626",
      "#B45309",
      "#CA8A04",
    ]);
  });

  it("should expose all supported leaf types", () => {
    expect(AUTUMN_LEAF_TYPES).toEqual([
      "maple",
      "oak",
      "birch",
      "ginkgo",
      "classic",
    ]);
  });
});

// --------------------------------------------------
// CREATE AUTUMN LEAF
// --------------------------------------------------

describe("createAutumnLeaf", () => {
  it("should create a particle instance", () => {
    const leaf = createAutumnLeaf({
      width: 800,
      height: 600,
    });

    expect(leaf).toBeInstanceOf(Object);
    expect(leaf).toHaveProperty("x");
    expect(leaf).toHaveProperty("y");
    expect(leaf).toHaveProperty("leafType");
    expect(leaf).toHaveProperty("color");
  });

  it("should generate positions within the canvas dimensions", () => {
    const random = createRandomSequence([
      0.25, 0.75, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5,
    ]);

    const leaf = createAutumnLeaf({
      width: 800,
      height: 400,
      random,
    });

    expect(leaf.x).toBe(200);
    expect(leaf.y).toBe(300);
  });

  it("should generate horizontal velocity within the configured range", () => {
    const leaf = createAutumnLeaf({
      width: 500,
      height: 400,
      random: () => 0.5,
    });

    expect(leaf.vx).toBe(0);
    expect(leaf.vx).toBeGreaterThanOrEqual(-17.5);
    expect(leaf.vx).toBeLessThanOrEqual(17.5);
  });

  it("should generate downward velocity within the configured range", () => {
    const leaf = createAutumnLeaf({
      width: 500,
      height: 400,
      random: () => 0.5,
    });

    expect(leaf.vy).toBe(47.5);
    expect(leaf.vy).toBeGreaterThanOrEqual(25);
    expect(leaf.vy).toBeLessThanOrEqual(70);
  });

  it("should generate valid size and opacity values", () => {
    const leaf = createAutumnLeaf({
      width: 500,
      height: 400,
      random: () => 0.5,
    });

    expect(leaf.size).toBe(12);
    expect(leaf.opacity).toBeCloseTo(0.825);
  });

  it("should generate valid rotation properties", () => {
    const leaf = createAutumnLeaf({
      width: 500,
      height: 400,
      random: () => 0.5,
    });

    expect(leaf.rotation).toBeCloseTo(Math.PI);
    expect(leaf.rotationSpeed).toBe(0);
  });

  it("should assign a color from the autumn palette", () => {
    const leaf = createAutumnLeaf({
      width: 500,
      height: 400,
      random: () => 0.5,
    });

    expect(AUTUMN_COLORS).toContain(leaf.color);
  });

  it("should assign a valid leaf type", () => {
    const leaf = createAutumnLeaf({
      width: 500,
      height: 400,
      random: () => 0.5,
    });

    expect(AUTUMN_LEAF_TYPES).toContain(leaf.leafType);
  });

  it("should use the provided leaf types", () => {
    const leaf = createAutumnLeaf({
      width: 500,
      height: 400,
      random: () => 0.5,
      leafTypes: ["ginkgo"],
    });

    expect(leaf.leafType).toBe("ginkgo");
  });

  it("should preserve the generated flutter properties", () => {
    const leaf = createAutumnLeaf({
      width: 500,
      height: 400,
      random: () => 0.5,
    });

    expect(leaf.flutterPhase).toBeCloseTo(Math.PI);
    expect(leaf.flutterSpeed).toBeCloseTo(1.35);
    expect(leaf.depth).toBeCloseTo(0.825);
  });

  it("should call the supplied random function", () => {
    const random = vi.fn(() => 0.5);

    createAutumnLeaf({
      width: 500,
      height: 400,
      random,
    });

    expect(random).toHaveBeenCalled();
  });

  it.each([
    [undefined, 400],
    [0, 400],
    [-100, 400],
    [NaN, 400],
    [Infinity, 400],
    [500, undefined],
    [500, 0],
    [500, -100],
    [500, NaN],
    [500, Infinity],
  ])("should reject invalid dimensions: width=%s, height=%s", (width, height) => {
    expect(() =>
      createAutumnLeaf({ width, height })
    ).toThrow(RangeError);
  });

  it("should reject a non-function random source", () => {
    expect(() =>
      createAutumnLeaf({
        width: 500,
        height: 400,
        random: 123,
      })
    ).toThrow(TypeError);
  });

  it.each([
    undefined,
    null,
    [],
    ["invalid"],
    ["maple", "invalid"],
    [123],
  ])("should reject invalid leaf types: %s", (leafTypes) => {
    expect(() =>
      createAutumnLeaf({
        width: 500,
        height: 400,
        leafTypes,
      })
    ).toThrow(TypeError);
  });
});

// --------------------------------------------------
// DRAW AUTUMN LEAF
// --------------------------------------------------

describe("drawAutumnLeaf", () => {
  let context;

  beforeEach(() => {
    context = createCanvasContext();
  });

  it.each(AUTUMN_LEAF_TYPES)(
    "should draw the %s leaf shape",
    (leafType) => {
      drawAutumnLeaf(context, createLeaf({ leafType }));

      expect(context.beginPath).toHaveBeenCalled();
      expect(context.fill).toHaveBeenCalled();
      expect(context.stroke).toHaveBeenCalled();
      expect(context.closePath).toHaveBeenCalled();
    }
  );

  it("should translate to the particle position", () => {
    const leaf = createLeaf({
      x: 120,
      y: 240,
    });

    drawAutumnLeaf(context, leaf);

    expect(context.translate).toHaveBeenCalledWith(120, 240);
  });

  it("should rotate using the particle rotation", () => {
    const leaf = createLeaf({
      rotation: 1.25,
    });

    drawAutumnLeaf(context, leaf);

    expect(context.rotate).toHaveBeenCalledWith(1.25);
  });

  it("should apply the default width scale", () => {
    drawAutumnLeaf(context, createLeaf());

    expect(context.scale).toHaveBeenCalledWith(0.85, 1);
  });

  it("should apply a custom width scale", () => {
    drawAutumnLeaf(
      context,
      createLeaf({ widthScale: 0.65 })
    );

    expect(context.scale).toHaveBeenCalledWith(0.65, 1);
  });

  it("should apply particle opacity", () => {
    drawAutumnLeaf(
      context,
      createLeaf({ opacity: 0.45 })
    );

    expect(context.globalAlpha).toBe(0.45);
  });

  it("should create a directional gradient", () => {
    drawAutumnLeaf(context, createLeaf({ size: 20 }));

    expect(context.createLinearGradient).toHaveBeenCalledWith(
      -20,
      -8,
      20,
      10
    );

    expect(context.gradient.addColorStop).toHaveBeenCalledWith(
      0,
      "#D97706"
    );

    expect(context.gradient.addColorStop).toHaveBeenCalledWith(
      0.48,
      "#D97706"
    );

    expect(context.gradient.addColorStop).toHaveBeenCalledWith(
      1,
      "#78350F"
    );
  });

  it("should use the generated gradient as fill style", () => {
    drawAutumnLeaf(context, createLeaf());

    expect(context.fillStyle).toBe(context.gradient);
  });

  it("should draw central and branching veins", () => {
    drawAutumnLeaf(
      context,
      createLeaf({ leafType: "maple" })
    );

    // One leaf body path, one central vein,
    // eight branching veins, and one highlight.
    expect(context.beginPath).toHaveBeenCalledTimes(11);
  });

  it("should draw fan-shaped veins for ginkgo leaves", () => {
    drawAutumnLeaf(
      context,
      createLeaf({ leafType: "ginkgo" })
    );

    // One body path, one central vein,
    // eight fan veins, and one highlight.
    expect(context.beginPath).toHaveBeenCalledTimes(11);
  });

  it("should restore canvas state after drawing", () => {
    drawAutumnLeaf(context, createLeaf());

    expect(context.save).toHaveBeenCalledTimes(2);
    expect(context.restore).toHaveBeenCalledTimes(2);
  });

  it("should restore canvas state when drawing throws", () => {
    context.fill.mockImplementation(() => {
      throw new Error("Canvas drawing failed");
    });

    expect(() =>
      drawAutumnLeaf(context, createLeaf())
    ).toThrow("Canvas drawing failed");

    expect(context.restore).toHaveBeenCalledTimes(2);
  });

  it("should reject an unsupported leaf type", () => {
    expect(() =>
      drawAutumnLeaf(
        context,
        createLeaf({ leafType: "unknown" })
      )
    ).toThrow(RangeError);
  });

  it("should use classic shape when leafType is missing", () => {
    const leaf = createLeaf();
    delete leaf.leafType;

    expect(() =>
      drawAutumnLeaf(context, leaf)
    ).not.toThrow();

    expect(context.fill).toHaveBeenCalled();
  });
});
