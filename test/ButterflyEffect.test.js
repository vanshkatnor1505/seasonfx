
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  ButterflyEffect,
  BUTTERFLY_COLORS,
} from "../src/seasons/ButterflyEffect.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function createEffect(options = {}) {
  return new ButterflyEffect({
    random: () => 0.5,
    ...options,
  });
}

function initializeEffect(options = {}) {
  const effect = createEffect(options);
  effect.initialize(800, 600);
  return effect;
}

function createButterfly(overrides = {}) {
  return {
    id: 0,
    x: 400,
    y: 300,
    vx: 10,
    vy: 5,
    speed: 1,
    size: 5,
    color: "#F472B6",
    wingPhase: 0,
    wingSpeed: 10,
    direction: 1,
    turnTimer: 10,
    turnInterval: 1,
    bobPhase: 0,
    bobSpeed: 2,
    bobAmount: 3,
    ...overrides,
  };
}

// --------------------------------------------------
// CONSTANTS AND CONSTRUCTOR
// --------------------------------------------------

describe("ButterflyEffect constructor", () => {
  it("should export the expected butterfly color palette", () => {
    expect(BUTTERFLY_COLORS).toEqual([
      "#F472B6",
      "#A78BFA",
      "#FB923C",
      "#F9A8D4",
      "#60A5FA",
      "#FDE68A",
    ]);
  });

  it("should initialize with default configuration", () => {
    const effect = new ButterflyEffect();

    expect(effect.count).toBe(3);
    expect(effect.random).toBe(Math.random);
    expect(effect.width).toBe(0);
    expect(effect.height).toBe(0);
    expect(effect.butterflies).toEqual([]);
    expect(effect.active).toBe(false);
    expect(effect.initialized).toBe(false);
    expect(effect.destroyed).toBe(false);
  });

  it("should accept custom count and random function", () => {
    const random = vi.fn(() => 0.25);

    const effect = new ButterflyEffect({
      count: 5,
      random,
    });

    expect(effect.count).toBe(5);
    expect(effect.random).toBe(random);
  });

  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
  ])("should reject invalid count: %s", (count) => {
    expect(() =>
      new ButterflyEffect({ count })
    ).toThrow(RangeError);
  });

  it("should accept zero butterflies", () => {
    const effect = new ButterflyEffect({
      count: 0,
    });

    expect(effect.count).toBe(0);
  });

  it("should reject a non-function random source", () => {
    expect(() =>
      new ButterflyEffect({
        random: 10,
      })
    ).toThrow(TypeError);
  });
});

// --------------------------------------------------
// RANDOM GENERATION
// --------------------------------------------------

describe("ButterflyEffect getRandom", () => {
  it("should generate a value within the requested range", () => {
    const effect = createEffect({
      random: () => 0.5,
    });

    expect(effect.getRandom(10, 20)).toBe(15);
  });

  it("should return the minimum when random returns zero", () => {
    const effect = createEffect({
      random: () => 0,
    });

    expect(effect.getRandom(10, 20)).toBe(10);
  });

  it("should return the maximum when random returns one", () => {
    const effect = createEffect({
      random: () => 1,
    });

    expect(effect.getRandom(10, 20)).toBe(20);
  });

  it("should support negative ranges", () => {
    const effect = createEffect({
      random: () => 0.5,
    });

    expect(effect.getRandom(-20, 20)).toBe(0);
  });
});

// --------------------------------------------------
// BUTTERFLY CREATION
// --------------------------------------------------

describe("ButterflyEffect createButterfly", () => {
  it("should create a butterfly with the expected properties", () => {
    const effect = initializeEffect({
      count: 1,
      random: () => 0.5,
    });

    const butterfly = effect.butterflies[0];

    expect(butterfly).toMatchObject({
      id: 0,
      x: 400,
      vx: 0,
      vy: 0,
      speed: 0.95,
      size: 4.5,
      color: "#FB923C",
      wingSpeed: 12,
      direction: 1,
      turnTimer: 1.25,
      turnInterval: 1.65,
      bobSpeed: 1.75,
      bobAmount: 3.5,
    });
  });

  it("should create the configured number of butterflies", () => {
    const effect = initializeEffect({
      count: 5,
    });

    expect(effect.butterflyCount).toBe(5);
  });

  it("should assign unique sequential IDs", () => {
    const effect = initializeEffect({
      count: 4,
    });

    expect(
      effect.butterflies.map((butterfly) => butterfly.id)
    ).toEqual([0, 1, 2, 3]);
  });

  it("should spawn butterflies within horizontal roaming bounds", () => {
    const effect = initializeEffect({
      count: 20,
      random: () => 0.5,
    });

    for (const butterfly of effect.butterflies) {
      expect(butterfly.x).toBeGreaterThanOrEqual(800 * 0.15);
      expect(butterfly.x).toBeLessThanOrEqual(800 * 0.85);
    }
  });

  it("should keep generated butterfly sizes within the configured range", () => {
    const effect = initializeEffect({
      count: 10,
      random: () => 0.5,
    });

    for (const butterfly of effect.butterflies) {
      expect(butterfly.size).toBeGreaterThanOrEqual(3.5);
      expect(butterfly.size).toBeLessThanOrEqual(5.5);
    }
  });

  it("should generate colors from the exported palette", () => {
    const effect = initializeEffect({
      count: 20,
      random: Math.random,
    });

    for (const butterfly of effect.butterflies) {
      expect(BUTTERFLY_COLORS).toContain(butterfly.color);
    }
  });

  it("should respect the minimum roaming height", () => {
    const effect = initializeEffect({
      count: 1,
      random: () => 0,
    });

    const butterfly = effect.butterflies[0];

    expect(butterfly.y).toBe(588);
  });

  it("should respect the maximum roaming height", () => {
    const effect = initializeEffect({
      count: 1,
      random: () => 1,
    });

    const butterfly = effect.butterflies[0];

    expect(butterfly.y).toBe(590);
  });

  it("should handle a short garden height", () => {
    const effect = createEffect({
      count: 1,
      random: () => 0.5,
    });

    effect.initialize(300, 20);

    const butterfly = effect.butterflies[0];

    expect(butterfly.y).toBeGreaterThanOrEqual(15);
    expect(butterfly.y).toBeLessThanOrEqual(20);
  });
});

// --------------------------------------------------
// INITIALIZATION
// --------------------------------------------------

describe("ButterflyEffect initialize", () => {
  it("should initialize dimensions and butterflies", () => {
    const effect = createEffect({
      count: 3,
    });

    effect.initialize(800, 600);

    expect(effect.width).toBe(800);
    expect(effect.height).toBe(600);
    expect(effect.initialized).toBe(true);
    expect(effect.butterflyCount).toBe(3);
  });

  it("should allow initialization with zero butterflies", () => {
    const effect = createEffect({
      count: 0,
    });

    effect.initialize(800, 600);

    expect(effect.initialized).toBe(true);
    expect(effect.butterflyCount).toBe(0);
  });

  it.each([
    [0, 100],
    [100, 0],
    [-1, 100],
    [100, -1],
    [NaN, 100],
    [100, NaN],
    [Infinity, 100],
    [100, Infinity],
  ])("should reject invalid dimensions %s x %s", (width, height) => {
    const effect = createEffect();

    expect(() =>
      effect.initialize(width, height)
    ).toThrow(RangeError);
  });

  it("should reject initialization after destruction", () => {
    const effect = createEffect();

    effect.destroy();

    expect(() =>
      effect.initialize(800, 600)
    ).toThrow("Cannot initialize a destroyed ButterflyEffect");
  });

  it("should replace existing butterflies when initialized again", () => {
    const effect = initializeEffect({
      count: 3,
    });

    const previousButterflies = effect.butterflies;

    effect.initialize(500, 400);

    expect(effect.butterflies).not.toBe(previousButterflies);
    expect(effect.butterflyCount).toBe(3);
    expect(effect.width).toBe(500);
    expect(effect.height).toBe(400);
  });
});

// --------------------------------------------------
// ENTER AND LEAVE
// --------------------------------------------------

describe("ButterflyEffect enter and leave", () => {
  it("should activate after entering an initialized garden", () => {
    const effect = initializeEffect();

    effect.enter();

    expect(effect.active).toBe(true);
    expect(effect.isActive).toBe(true);
  });

  it("should initialize automatically when entering after dimensions are available", () => {
    const effect = createEffect({
      count: 4,
    });

    effect.width = 800;
    effect.height = 600;

    effect.enter();

    expect(effect.initialized).toBe(true);
    expect(effect.active).toBe(true);
    expect(effect.butterflyCount).toBe(4);
  });

  it("should remain inactive when entering without valid dimensions", () => {
    const effect = createEffect();

    effect.enter();

    expect(effect.initialized).toBe(false);
    expect(effect.active).toBe(false);
  });

  it("should deactivate after leaving", () => {
    const effect = initializeEffect();

    effect.enter();
    effect.leave();

    expect(effect.active).toBe(false);
    expect(effect.isActive).toBe(false);
  });

  it("should not activate after destruction", () => {
    const effect = initializeEffect();

    effect.destroy();
    effect.enter();

    expect(effect.active).toBe(false);
  });

  it("should allow repeated enter and leave operations", () => {
    const effect = initializeEffect();

    effect.enter();
    effect.leave();
    effect.enter();
    effect.leave();

    expect(effect.active).toBe(false);
    expect(effect.initialized).toBe(true);
  });
});

// --------------------------------------------------
// UPDATE
// --------------------------------------------------

describe("ButterflyEffect update", () => {
  let effect;

  beforeEach(() => {
    effect = initializeEffect({
      count: 1,
      random: () => 0.5,
    });

    effect.enter();
  });

  it("should ignore updates when inactive", () => {
    const butterfly = effect.butterflies[0];

    effect.leave();

    const previous = { ...butterfly };

    effect.update(0.05);

    expect(butterfly).toEqual(previous);
  });

  it("should ignore updates when not initialized", () => {
    const uninitialized = createEffect({
      count: 1,
    });

    uninitialized.active = true;

    uninitialized.update(0.05);

    expect(uninitialized.butterflyCount).toBe(0);
  });

  it("should ignore updates after destruction", () => {
    effect.destroy();

    expect(() => effect.update(0.05)).not.toThrow();
    expect(effect.butterflyCount).toBe(0);
  });

  it.each([
    0,
    -1,
    NaN,
    Infinity,
    -Infinity,
  ])("should ignore invalid delta time: %s", (deltaTime) => {
    const butterfly = effect.butterflies[0];
    const previous = { ...butterfly };

    effect.update(deltaTime);

    expect(butterfly).toEqual(previous);
  });

  it("should advance wing and bob phases", () => {
    const butterfly = effect.butterflies[0];

    effect.update(0.05);

    expect(butterfly.wingPhase).toBeCloseTo(0.6);
    expect(butterfly.bobPhase).toBeCloseTo(0.0875);
  });

  it("should move butterflies using velocity, speed and elapsed time", () => {
    const butterfly = effect.butterflies[0];

    butterfly.x = 400;
    butterfly.y = 300;
    butterfly.vx = 10;
    butterfly.vy = 5;
    butterfly.speed = 2;
    butterfly.turnTimer = 10;

    effect.update(0.05);

    expect(butterfly.x).toBeCloseTo(401);
    expect(butterfly.y).toBeCloseTo(300.5);
  });

  it("should cap elapsed time at 0.1 seconds", () => {
    const butterfly = effect.butterflies[0];

    butterfly.x = 400;
    butterfly.y = 300;
    butterfly.vx = 10;
    butterfly.vy = 5;
    butterfly.speed = 1;
    butterfly.turnTimer = 10;

    effect.update(1);

    expect(butterfly.x).toBeCloseTo(401);
    expect(butterfly.y).toBeCloseTo(300.5);
    expect(butterfly.wingPhase).toBeCloseTo(1.2);
  });

  it("should decrement the turn timer", () => {
    const butterfly = effect.butterflies[0];

    butterfly.turnTimer = 1;

    effect.update(0.05);

    expect(butterfly.turnTimer).toBeCloseTo(0.95);
  });

  it("should turn when the turn timer expires", () => {
    const butterfly = effect.butterflies[0];

    butterfly.turnTimer = 0.01;
    butterfly.turnInterval = 1.5;
    effect.random = () => 0;

    effect.update(0.05);

    expect(butterfly.turnTimer).toBe(1.5);
    expect(butterfly.direction).toBe(-1);
    expect(butterfly.vx).toBe(-22);
    expect(butterfly.vy).toBe(-12);
  });

  it("should keep butterflies inside the left horizontal boundary", () => {
    const butterfly = effect.butterflies[0];

    butterfly.x = 0;
    butterfly.vx = -10;
    butterfly.turnTimer = 10;

    effect.update(0.05);

    expect(butterfly.x).toBe(butterfly.size * 2);
    expect(butterfly.vx).toBe(10);
    expect(butterfly.direction).toBe(1);
  });

  it("should keep butterflies inside the right horizontal boundary", () => {
    const butterfly = effect.butterflies[0];

    butterfly.x = 799;
    butterfly.vx = 10;
    butterfly.turnTimer = 10;

    effect.update(0.05);

    expect(butterfly.x).toBe(800 - butterfly.size * 2);
    expect(butterfly.vx).toBe(-10);
    expect(butterfly.direction).toBe(-1);
  });

  it("should keep butterflies inside the upper vertical boundary", () => {
    const butterfly = effect.butterflies[0];

    butterfly.y = 100;
    butterfly.vy = -10;
    butterfly.turnTimer = 10;

    effect.update(0.05);

    expect(butterfly.y).toBe(180);
    expect(butterfly.vy).toBe(10);
  });

  it("should keep butterflies inside the lower vertical boundary", () => {
    const butterfly = effect.butterflies[0];

    butterfly.y = 599;
    butterfly.vy = 10;
    butterfly.turnTimer = 10;

    effect.update(0.05);

    expect(butterfly.y).toBe(588);
    expect(butterfly.vy).toBe(-10);
  });

  it("should not exceed the vertical minimum when garden height is small", () => {
    effect.resize(800, 20);

    const butterfly = effect.butterflies[0];

    butterfly.y = 0;
    butterfly.vy = -10;
    butterfly.turnTimer = 10;

    effect.update(0.05);

    expect(butterfly.y).toBe(8);
    expect(butterfly.vy).toBe(10);
  });
});

// --------------------------------------------------
// RESIZE
// --------------------------------------------------

describe("ButterflyEffect resize", () => {
  it("should update dimensions", () => {
    const effect = initializeEffect();

    effect.resize(400, 300);

    expect(effect.width).toBe(400);
    expect(effect.height).toBe(300);
  });

  it("should scale butterfly positions proportionally", () => {
    const effect = initializeEffect({
      count: 1,
    });

    const butterfly = effect.butterflies[0];

    butterfly.x = 400;
    butterfly.y = 300;

    effect.resize(400, 300);

    expect(butterfly.x).toBe(200);
    expect(butterfly.y).toBe(150);
  });

  it("should preserve positions when dimensions do not change", () => {
    const effect = initializeEffect({
      count: 1,
    });

    const butterfly = effect.butterflies[0];

    const previousX = butterfly.x;
    const previousY = butterfly.y;

    effect.resize(800, 600);

    expect(butterfly.x).toBe(previousX);
    expect(butterfly.y).toBe(previousY);
  });

  it("should clamp butterfly positions after resizing", () => {
    const effect = initializeEffect({
      count: 1,
    });

    const butterfly = effect.butterflies[0];

    butterfly.x = 800;
    butterfly.y = 600;

    effect.resize(100, 100);

    expect(butterfly.x).toBe(100);
    expect(butterfly.y).toBe(100);
  });

  it("should ignore invalid resize dimensions", () => {
    const effect = initializeEffect();

    const previousWidth = effect.width;
    const previousHeight = effect.height;
    const previousPositions = effect.butterflies.map(
      ({ x, y }) => ({ x, y })
    );

    effect.resize(0, 100);
    effect.resize(100, -1);
    effect.resize(NaN, 100);
    effect.resize(100, Infinity);

    expect(effect.width).toBe(previousWidth);
    expect(effect.height).toBe(previousHeight);

    expect(
      effect.butterflies.map(({ x, y }) => ({ x, y }))
    ).toEqual(previousPositions);
  });

  it("should update dimensions without creating butterflies before initialization", () => {
    const effect = createEffect({
      count: 3,
    });

    effect.resize(500, 400);

    expect(effect.width).toBe(500);
    expect(effect.height).toBe(400);
    expect(effect.initialized).toBe(false);
    expect(effect.butterflyCount).toBe(0);
  });

  it("should do nothing when resizing after destruction", () => {
    const effect = initializeEffect();

    effect.destroy();

    effect.resize(500, 400);

    expect(effect.width).toBe(800);
    expect(effect.height).toBe(600);
  });
});

// --------------------------------------------------
// SET COUNT
// --------------------------------------------------

describe("ButterflyEffect setCount", () => {
  it("should update count before initialization", () => {
    const effect = createEffect({
      count: 3,
    });

    effect.setCount(5);

    expect(effect.count).toBe(5);
    expect(effect.butterflyCount).toBe(0);
  });

  it("should add butterflies when count increases", () => {
    const effect = initializeEffect({
      count: 2,
    });

    effect.setCount(5);

    expect(effect.count).toBe(5);
    expect(effect.butterflyCount).toBe(5);
  });

  it("should assign sequential IDs to newly added butterflies", () => {
    const effect = initializeEffect({
      count: 2,
    });

    effect.setCount(4);

    expect(
      effect.butterflies.map(({ id }) => id)
    ).toEqual([0, 1, 2, 3]);
  });

  it("should remove butterflies when count decreases", () => {
    const effect = initializeEffect({
      count: 5,
    });

    effect.setCount(2);

    expect(effect.count).toBe(2);
    expect(effect.butterflyCount).toBe(2);
  });

  it("should remove all butterflies when count becomes zero", () => {
    const effect = initializeEffect({
      count: 3,
    });

    effect.setCount(0);

    expect(effect.count).toBe(0);
    expect(effect.butterflyCount).toBe(0);
  });

  it("should preserve existing butterfly objects when increasing count", () => {
    const effect = initializeEffect({
      count: 2,
    });

    const first = effect.butterflies[0];
    const second = effect.butterflies[1];

    effect.setCount(4);

    expect(effect.butterflies[0]).toBe(first);
    expect(effect.butterflies[1]).toBe(second);
  });

  it("should reject invalid counts", () => {
    const effect = initializeEffect();

    for (const count of [-1, 1.5, NaN, Infinity]) {
      expect(() =>
        effect.setCount(count)
      ).toThrow(RangeError);
    }
  });

  it("should allow changing count after destruction", () => {
    const effect = initializeEffect({
      count: 2,
    });

    effect.destroy();

    effect.setCount(5);

    expect(effect.count).toBe(5);
    expect(effect.butterflyCount).toBe(0);
    expect(effect.destroyed).toBe(true);
  });
});

// --------------------------------------------------
// DESTROY AND GETTERS
// --------------------------------------------------

describe("ButterflyEffect destroy", () => {
  it("should clear all butterflies and deactivate the effect", () => {
    const effect = initializeEffect({
      count: 3,
    });

    effect.enter();
    effect.destroy();

    expect(effect.active).toBe(false);
    expect(effect.initialized).toBe(false);
    expect(effect.destroyed).toBe(true);
    expect(effect.butterflies).toEqual([]);
    expect(effect.butterflyCount).toBe(0);
  });

  it("should be safe to destroy more than once", () => {
    const effect = initializeEffect();

    effect.destroy();

    expect(() => effect.destroy()).not.toThrow();
    expect(effect.destroyed).toBe(true);
  });

  it("should expose accurate lifecycle getters", () => {
    const effect = initializeEffect({
      count: 2,
    });

    expect(effect.butterflyCount).toBe(2);
    expect(effect.isActive).toBe(false);
    expect(effect.isInitialized).toBe(true);

    effect.enter();

    expect(effect.isActive).toBe(true);

    effect.leave();

    expect(effect.isActive).toBe(false);
  });
});
