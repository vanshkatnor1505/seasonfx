
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import {
  AutumnSurfaceRenderer,
} from "../src/seasons/AutumnSurfaceRenderer.js";

import { drawAutumnLeaf } from "../src/seasons/autumn.js";

vi.mock("../src/seasons/autumn.js", () => ({
  drawAutumnLeaf: vi.fn(),
}));

function createCanvas() {
  const context = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    globalAlpha: 1,
    shadowColor: "",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
  };

  const canvas = {
    width: 0,
    height: 0,
    style: {},
    getContext: vi.fn(() => context),
  };

  return { canvas, context };
}

function createAccumulator(leaves = []) {
  return {
    getLeaves: vi.fn(() => leaves),
  };
}

function createFlyingLeaf(overrides = {}) {
  return {
    x: 100,
    y: 100,
    size: 10,
    vx: 0,
    vy: 100,
    rotation: 0,
    rotationSpeed: 1,
    color: "#D97706",
    leafType: "maple",
    opacity: 1,
    ...overrides,
  };
}

function createAnimationEnvironment() {
  let nextId = 1;
  const callbacks = new Map();

  const request = vi.fn((callback) => {
    const id = nextId++;
    callbacks.set(id, callback);
    return id;
  });

  const cancel = vi.fn((id) => {
    callbacks.delete(id);
  });

  return {
    request,
    cancel,
    callbacks,

    run(id, timestamp) {
      const callback = callbacks.get(id);

      if (!callback) {
        throw new Error(`No animation callback registered for ID ${id}`);
      }

      callbacks.delete(id);
      callback(timestamp);
    },

    latestId() {
      return Math.max(...callbacks.keys());
    },
  };
}

describe("AutumnSurfaceRenderer constructor", () => {
  it("should initialize with default configuration", () => {
    const { canvas } = createCanvas();
    const renderer = new AutumnSurfaceRenderer(canvas);

    expect(renderer.canvas).toBe(canvas);
    expect(renderer.width).toBe(0);
    expect(renderer.height).toBe(0);
    expect(renderer.maxFlyingLeaves).toBe(80);
    expect(renderer.flyingLeaves).toEqual([]);
    expect(renderer.animationId).toBeNull();
    expect(renderer.lastTimestamp).toBeNull();
    expect(renderer.isDestroyed).toBe(false);
    expect(renderer.activeFlyingLeaves).toBe(0);
    expect(renderer.isAnimating).toBe(false);
  });

  it("should accept custom maxFlyingLeaves", () => {
    const { canvas } = createCanvas();

    const renderer = new AutumnSurfaceRenderer(canvas, {
      maxFlyingLeaves: 25,
    });

    expect(renderer.maxFlyingLeaves).toBe(25);
  });

  it("should reject an invalid canvas", () => {
    expect(() => new AutumnSurfaceRenderer(null)).toThrow(TypeError);

    expect(() =>
      new AutumnSurfaceRenderer({})
    ).toThrow(TypeError);
  });

  it("should reject an invalid maximum flying leaf count", () => {
    const { canvas } = createCanvas();

    for (const maxFlyingLeaves of [0, -1, 1.5, NaN, Infinity]) {
      expect(() =>
        new AutumnSurfaceRenderer(canvas, {
          maxFlyingLeaves,
        })
      ).toThrow(RangeError);
    }
  });

  it("should reject a canvas without a 2D context", () => {
    const canvas = {
      getContext: vi.fn(() => null),
    };

    expect(() =>
      new AutumnSurfaceRenderer(canvas)
    ).toThrow("Unable to create 2D canvas context");
  });

  it("should use the provided pixel ratio", () => {
    const { canvas } = createCanvas();

    const renderer = new AutumnSurfaceRenderer(canvas, {
      pixelRatio: 2,
    });

    expect(renderer.pixelRatio).toBe(2);
  });

  it("should fall back to the global device pixel ratio", () => {
    const { canvas } = createCanvas();

    vi.stubGlobal("devicePixelRatio", 3);

    const renderer = new AutumnSurfaceRenderer(canvas);

    expect(renderer.pixelRatio).toBe(3);
  });

  it("should use pixel ratio 1 when no global value exists", () => {
    const { canvas } = createCanvas();

    vi.stubGlobal("devicePixelRatio", undefined);

    const renderer = new AutumnSurfaceRenderer(canvas);

    expect(renderer.pixelRatio).toBe(1);
  });

  it("should reject invalid pixel ratios", () => {
    const { canvas } = createCanvas();

    for (const pixelRatio of [0, -1, NaN, Infinity, -Infinity]) {
      expect(() =>
        new AutumnSurfaceRenderer(canvas, {
          pixelRatio,
        })
      ).toThrow(RangeError);
    }
  });
});

describe("AutumnSurfaceRenderer resize", () => {
  let renderer;
  let canvas;
  let context;

  beforeEach(() => {
    ({ canvas, context } = createCanvas());

    renderer = new AutumnSurfaceRenderer(canvas, {
      pixelRatio: 2,
    });
  });

  it("should update logical dimensions", () => {
    renderer.resize(400, 250);

    expect(renderer.width).toBe(400);
    expect(renderer.height).toBe(250);
  });

  it("should scale canvas backing dimensions by pixel ratio", () => {
    renderer.resize(400, 250);

    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(500);
  });

  it("should round backing dimensions", () => {
    renderer.resize(100.3, 50.7);

    expect(canvas.width).toBe(201);
    expect(canvas.height).toBe(101);
  });

  it("should update canvas CSS dimensions", () => {
    renderer.resize(400, 250);

    expect(canvas.style.width).toBe("400px");
    expect(canvas.style.height).toBe("250px");
  });

  it("should configure the context transform", () => {
    renderer.resize(400, 250);

    expect(context.setTransform).toHaveBeenCalledWith(
      2, 0, 0, 2, 0, 0
    );
  });

  it("should draw the current frame after resizing", () => {
    const update = vi.fn();

    renderer.setUpdateCallback(update);
    renderer.resize(400, 250);

    expect(update).toHaveBeenCalledTimes(1);
  });

  it("should clear the canvas after resizing when no update callback exists", () => {
    renderer.resize(400, 250);

    expect(context.clearRect).toHaveBeenCalledWith(
      0, 0, 400, 250
    );
  });

  it.each([
    [0, 100],
    [100, 0],
    [-1, 100],
    [100, -1],
    [NaN, 100],
    [100, Infinity],
  ])("should reject invalid dimensions %s x %s", (width, height) => {
    expect(() => renderer.resize(width, height)).toThrow(RangeError);
  });

  it("should reject resizing after destruction", () => {
    renderer.destroy();

    expect(() => renderer.resize(100, 100)).toThrow(
      "AutumnSurfaceRenderer has been destroyed"
    );
  });
});

describe("AutumnSurfaceRenderer clear", () => {
  it("should clear the logical canvas dimensions", () => {
    const { canvas, context } = createCanvas();
    const renderer = new AutumnSurfaceRenderer(canvas);

    renderer.resize(300, 200);
    context.clearRect.mockClear();

    renderer.clear();

    expect(context.clearRect).toHaveBeenCalledWith(
      0, 0, 300, 200
    );
  });

  it("should safely do nothing when context is unavailable", () => {
    const { canvas } = createCanvas();
    const renderer = new AutumnSurfaceRenderer(canvas);

    renderer.context = null;

    expect(() => renderer.clear()).not.toThrow();
  });
});

describe("AutumnSurfaceRenderer draw", () => {
  let renderer;
  let context;

  beforeEach(() => {
    const setup = createCanvas();

    context = setup.context;
    renderer = new AutumnSurfaceRenderer(setup.canvas);

    renderer.resize(400, 300);

    vi.clearAllMocks();
  });

  it("should reject an invalid accumulator", () => {
    expect(() => renderer.draw(null)).toThrow(TypeError);

    expect(() =>
      renderer.draw({})
    ).toThrow(TypeError);
  });

  it("should reject invalid opacity", () => {
    const accumulator = createAccumulator();

    for (const opacity of [-1, 1.1, NaN, Infinity]) {
      expect(() =>
        renderer.draw(accumulator, { opacity })
      ).toThrow(RangeError);
    }
  });

  it("should clear the canvas before drawing", () => {
    renderer.draw(createAccumulator());

    expect(context.clearRect).toHaveBeenCalledWith(
      0, 0, 400, 300
    );
  });

  it("should not draw leaves when opacity is zero", () => {
    renderer.draw(
      createAccumulator([{ x: 10, y: 20, size: 5 }]),
      { opacity: 0 }
    );

    expect(drawAutumnLeaf).not.toHaveBeenCalled();
  });

  it("should draw accumulated leaves", () => {
    renderer.draw(
      createAccumulator([
        { x: 20, y: 10, size: 5, opacity: 1 },
      ])
    );

    expect(drawAutumnLeaf).toHaveBeenCalledTimes(1);
  });

  it("should convert accumulated leaf depth to canvas Y coordinates", () => {
    renderer.draw(
      createAccumulator([
        { x: 20, y: 40, size: 5 },
      ])
    );

    expect(drawAutumnLeaf).toHaveBeenCalledWith(
      context,
      expect.objectContaining({
        x: 20,
        y: 260,
      })
    );
  });

  it("should draw smaller accumulated leaves before larger leaves", () => {
    renderer.draw(
      createAccumulator([
        { x: 10, y: 10, size: 20 },
        { x: 20, y: 20, size: 5 },
        { x: 30, y: 30, size: 10 },
      ])
    );

    const drawnSizes = drawAutumnLeaf.mock.calls.map(
      ([, leaf]) => leaf.size
    );

    expect(drawnSizes).toEqual([5, 10, 20]);
  });

  it("should apply overall opacity to accumulated leaves", () => {
    renderer.draw(
      createAccumulator([
        { x: 10, y: 10, size: 5, opacity: 0.8 },
      ]),
      { opacity: 0.5 }
    );

    expect(drawAutumnLeaf).toHaveBeenCalledWith(
      context,
      expect.objectContaining({
        opacity: 0.4,
      })
    );
  });

  it("should default missing leaf opacity to one", () => {
    renderer.draw(
      createAccumulator([
        { x: 10, y: 10, size: 5 },
      ]),
      { opacity: 0.5 }
    );

    expect(drawAutumnLeaf).toHaveBeenCalledWith(
      context,
      expect.objectContaining({
        opacity: 0.5,
      })
    );
  });

  it("should draw flying leaves after accumulated leaves", () => {
    renderer.flyingLeaves = [
      createFlyingLeaf({ x: 100, size: 8 }),
    ];

    renderer.draw(
      createAccumulator([
        { x: 20, y: 10, size: 5 },
      ])
    );

    expect(drawAutumnLeaf).toHaveBeenCalledTimes(2);

    expect(
      drawAutumnLeaf.mock.calls[0][1].size
    ).toBe(5);

    expect(
      drawAutumnLeaf.mock.calls[1][1].size
    ).toBe(8);
  });

  it("should apply overall opacity to flying leaves", () => {
    renderer.flyingLeaves = [
      createFlyingLeaf({ opacity: 0.8 }),
    ];

    renderer.draw(
      createAccumulator(),
      { opacity: 0.5 }
    );

    expect(drawAutumnLeaf).toHaveBeenCalledWith(
      context,
      expect.objectContaining({
        opacity: 0.4,
      })
    );
  });

  it("should restore canvas context when drawing completes", () => {
    renderer.draw(
      createAccumulator([{ x: 10, y: 10, size: 5 }])
    );

    expect(context.save).toHaveBeenCalled();
    expect(context.restore).toHaveBeenCalled();
  });

  it("should restore canvas context when drawing throws", () => {
    drawAutumnLeaf.mockImplementationOnce(() => {
      throw new Error("Drawing failed");
    });

    expect(() =>
      renderer.draw(
        createAccumulator([{ x: 10, y: 10, size: 5 }])
      )
    ).toThrow("Drawing failed");

    expect(context.restore).toHaveBeenCalled();
  });

  it("should ignore drawing after destruction", () => {
    renderer.destroy();
    vi.clearAllMocks();

    expect(() =>
      renderer.draw(createAccumulator())
    ).not.toThrow();

    expect(drawAutumnLeaf).not.toHaveBeenCalled();
  });
});

describe("AutumnSurfaceRenderer drawLeaf", () => {
  it("should apply shadow and opacity settings", () => {
    const { canvas, context } = createCanvas();
    const renderer = new AutumnSurfaceRenderer(canvas);

    const leaf = createFlyingLeaf({
      size: 20,
      opacity: 0.6,
    });

    renderer.drawLeaf(leaf);

    expect(context.globalAlpha).toBe(0.6);
    expect(context.shadowColor).toBe(
      "rgba(45, 25, 10, 0.22)"
    );
    expect(context.shadowBlur).toBe(2.4);
    expect(context.shadowOffsetX).toBe(1);
    expect(context.shadowOffsetY).toBe(1.5);

    expect(drawAutumnLeaf).toHaveBeenCalledWith(
      context,
      leaf
    );
  });

  it("should use a minimum shadow blur of one", () => {
    const { canvas, context } = createCanvas();
    const renderer = new AutumnSurfaceRenderer(canvas);

    renderer.drawLeaf(createFlyingLeaf({ size: 1 }));

    expect(context.shadowBlur).toBe(1);
  });

  it("should restore context when leaf drawing throws", () => {
    const { canvas, context } = createCanvas();
    const renderer = new AutumnSurfaceRenderer(canvas);

    drawAutumnLeaf.mockImplementationOnce(() => {
      throw new Error("Leaf draw failed");
    });

    expect(() =>
      renderer.drawLeaf(createFlyingLeaf())
    ).toThrow("Leaf draw failed");

    expect(context.restore).toHaveBeenCalled();
  });
});

describe("AutumnSurfaceRenderer addFlyingLeaves", () => {
  let renderer;
  let animation;

  beforeEach(() => {
    animation = createAnimationEnvironment();

    vi.stubGlobal("requestAnimationFrame", animation.request);
    vi.stubGlobal("cancelAnimationFrame", animation.cancel);

    const { canvas } = createCanvas();

    renderer = new AutumnSurfaceRenderer(canvas, {
      maxFlyingLeaves: 3,
    });

    renderer.resize(400, 300);
  });

  it("should add valid flying leaves", () => {
    const added = renderer.addFlyingLeaves([
      createFlyingLeaf(),
      createFlyingLeaf({ x: 200 }),
    ]);

    expect(added).toBe(2);
    expect(renderer.activeFlyingLeaves).toBe(2);
  });

  it("should apply default physics properties", () => {
    renderer.addFlyingLeaves([
      {
        x: 100,
        y: 100,
        size: 10,
      },
    ]);

    expect(renderer.flyingLeaves[0]).toMatchObject({
      vx: 0,
      vy: -30,
      rotationSpeed: 1,
      rotation: 0,
      age: 0,
      duration: 2.5,
      opacity: 1,
      baseOpacity: 1,
    });
  });

  it("should preserve valid supplied physics properties", () => {
    renderer.addFlyingLeaves([
      createFlyingLeaf({
        vx: 12,
        vy: 30,
        rotationSpeed: 2,
        rotation: 0.4,
        duration: 4,
        opacity: 0.7,
      }),
    ]);

    expect(renderer.flyingLeaves[0]).toMatchObject({
      vx: 12,
      vy: 30,
      rotationSpeed: 2,
      rotation: 0.4,
      duration: 4,
      opacity: 0.7,
      baseOpacity: 0.7,
    });
  });

  it("should clamp opacity to the range zero through one", () => {
    renderer.addFlyingLeaves([
      createFlyingLeaf({ opacity: 2 }),
    ]);

    expect(renderer.flyingLeaves[0].opacity).toBe(1);
    expect(renderer.flyingLeaves[0].baseOpacity).toBe(1);
  });

  it("should clamp negative opacity to zero", () => {
    renderer.addFlyingLeaves([
      createFlyingLeaf({ opacity: -1 }),
    ]);

    expect(renderer.flyingLeaves[0].opacity).toBe(0);
  });

  it("should use default opacity for non-finite opacity", () => {
    renderer.addFlyingLeaves([
      createFlyingLeaf({ opacity: NaN }),
    ]);

    expect(renderer.flyingLeaves[0].opacity).toBe(1);
  });

  it("should reject invalid leaf positions and sizes", () => {
    const added = renderer.addFlyingLeaves([
      null,
      {},
      createFlyingLeaf({ x: NaN }),
      createFlyingLeaf({ y: Infinity }),
      createFlyingLeaf({ size: 0 }),
      createFlyingLeaf({ size: -1 }),
      createFlyingLeaf({ size: NaN }),
    ]);

    expect(added).toBe(0);
    expect(renderer.activeFlyingLeaves).toBe(0);
  });

  it("should reject invalid durations", () => {
    const added = renderer.addFlyingLeaves([
      createFlyingLeaf({ duration: 0 }),
      createFlyingLeaf({ duration: -1 }),
      createFlyingLeaf({ duration: NaN }),
      createFlyingLeaf({ duration: Infinity }),
    ]);

    expect(added).toBe(0);
  });

  it("should ignore a non-array argument", () => {
    expect(renderer.addFlyingLeaves(null)).toBe(0);
    expect(renderer.addFlyingLeaves({})).toBe(0);
  });

  it("should respect maximum flying leaf capacity", () => {
    const added = renderer.addFlyingLeaves([
      createFlyingLeaf(),
      createFlyingLeaf(),
      createFlyingLeaf(),
      createFlyingLeaf(),
      createFlyingLeaf(),
    ]);

    expect(added).toBe(3);
    expect(renderer.activeFlyingLeaves).toBe(3);
  });

  it("should skip invalid leaves without consuming capacity", () => {
    const added = renderer.addFlyingLeaves([
      null,
      createFlyingLeaf({ size: 0 }),
      createFlyingLeaf(),
      createFlyingLeaf(),
    ]);

    expect(added).toBe(2);
    expect(renderer.activeFlyingLeaves).toBe(2);
  });

  it("should start animation when leaves are added", () => {
    renderer.addFlyingLeaves([createFlyingLeaf()]);

    expect(animation.request).toHaveBeenCalledTimes(1);
    expect(renderer.isAnimating).toBe(true);
  });

  it("should draw the current frame when leaves are added", () => {
    const update = vi.fn();

    renderer.setUpdateCallback(update);

    renderer.addFlyingLeaves([createFlyingLeaf()]);

    expect(update).toHaveBeenCalledTimes(1);
  });

  it("should not add leaves after destruction", () => {
    renderer.destroy();

    expect(
      renderer.addFlyingLeaves([createFlyingLeaf()])
    ).toBe(0);
  });

  it("should not animate when all supplied leaves are invalid", () => {
    renderer.addFlyingLeaves([
      createFlyingLeaf({ size: -1 }),
    ]);

    expect(animation.request).not.toHaveBeenCalled();
  });
});

describe("AutumnSurfaceRenderer settleLeaf", () => {
  let renderer;

  beforeEach(() => {
    const { canvas } = createCanvas();

    renderer = new AutumnSurfaceRenderer(canvas);
    renderer.resize(100, 200);
  });

  it("should notify the settled callback", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    renderer.settleLeaf(
      createFlyingLeaf({
        x: 40,
        size: 12,
        rotation: 0.4,
        color: "#EA580C",
        leafType: "oak",
        opacity: 0.6,
      })
    );

    expect(callback).toHaveBeenCalledWith({
      x: 40,
      size: 12,
      rotation: 0.4,
      color: "#EA580C",
      leafType: "oak",
      opacity: 0.6,
    });
  });

  it("should clamp landing position to the left boundary", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    renderer.settleLeaf(
      createFlyingLeaf({ x: -50 })
    );

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({ x: 0 })
    );
  });

  it("should clamp landing position below the right boundary", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    renderer.settleLeaf(
      createFlyingLeaf({ x: 150 })
    );

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({ x: 99.999 })
    );
  });

  it("should prefer baseOpacity when available", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    renderer.settleLeaf(
      createFlyingLeaf({
        opacity: 0.4,
        baseOpacity: 0.9,
      })
    );

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({ opacity: 0.9 })
    );
  });

  it("should use default opacity when neither opacity property exists", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    const leaf = createFlyingLeaf();

    delete leaf.opacity;

    renderer.settleLeaf(leaf);

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({ opacity: 1 })
    );
  });

  it("should not notify without a callback", () => {
    expect(() =>
      renderer.settleLeaf(createFlyingLeaf())
    ).not.toThrow();
  });

  it("should not notify when renderer width is zero", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);
    renderer.width = 0;

    renderer.settleLeaf(createFlyingLeaf());

    expect(callback).not.toHaveBeenCalled();
  });
});

describe("AutumnSurfaceRenderer animation lifecycle", () => {
  let renderer;
  let animation;

  beforeEach(() => {
    animation = createAnimationEnvironment();

    vi.stubGlobal("requestAnimationFrame", animation.request);
    vi.stubGlobal("cancelAnimationFrame", animation.cancel);

    const { canvas } = createCanvas();

    renderer = new AutumnSurfaceRenderer(canvas);
    renderer.resize(400, 300);
  });

  it("should start animation when flying leaves exist", () => {
    renderer.flyingLeaves.push(createFlyingLeaf());

    renderer.startAnimation();

    expect(renderer.isAnimating).toBe(true);
    expect(animation.request).toHaveBeenCalledTimes(1);
  });

  it("should not start animation without flying leaves", () => {
    renderer.startAnimation();

    expect(animation.request).not.toHaveBeenCalled();
  });

  it("should not schedule duplicate animation frames", () => {
    renderer.flyingLeaves.push(createFlyingLeaf());

    renderer.startAnimation();
    renderer.startAnimation();

    expect(animation.request).toHaveBeenCalledTimes(1);
  });

  it("should reset the timestamp when starting animation", () => {
    renderer.lastTimestamp = 500;

    renderer.flyingLeaves.push(createFlyingLeaf());
    renderer.startAnimation();

    expect(renderer.lastTimestamp).toBeNull();
  });

  it("should cancel the active animation frame", () => {
    renderer.flyingLeaves.push(createFlyingLeaf());
    renderer.startAnimation();

    const id = renderer.animationId;

    renderer.stopAnimation();

    expect(animation.cancel).toHaveBeenCalledWith(id);
    expect(renderer.animationId).toBeNull();
    expect(renderer.lastTimestamp).toBeNull();
  });

  it("should safely stop when no frame is scheduled", () => {
    expect(() => renderer.stopAnimation()).not.toThrow();

    expect(animation.cancel).not.toHaveBeenCalled();
  });

  it("should ignore animation callbacks after destruction", () => {
    renderer.flyingLeaves.push(createFlyingLeaf());
    renderer.startAnimation();

    const id = renderer.animationId;

    renderer.destroy();

    expect(() =>
      renderer.animate(1000)
    ).not.toThrow();

    expect(renderer.isDestroyed).toBe(true);
    expect(renderer.animationId).toBeNull();
    expect(animation.cancel).toHaveBeenCalledWith(id);
  });

  it("should cap delta time at 0.05 seconds", () => {
    const leaf = createFlyingLeaf({
      x: 100,
      y: 50,
      vx: 10,
      vy: 0,
      size: 5,
    });

    renderer.flyingLeaves = [leaf];

    renderer.animate(1000);
    renderer.animate(2000);

    expect(leaf.x).toBeCloseTo(100.5);
  });

  it("should clamp negative delta time to zero", () => {
    const leaf = createFlyingLeaf({
      x: 100,
      y: 50,
      vx: 10,
      vy: 0,
      size: 5,
    });

    renderer.flyingLeaves = [leaf];

    renderer.animate(1000);
    renderer.animate(900);

    expect(leaf.x).toBe(100);
  });

  it("should update position, gravity and rotation", () => {
    const leaf = createFlyingLeaf({
      x: 100,
      y: 50,
      vx: 20,
      vy: 10,
      rotation: 0,
      rotationSpeed: 2,
      size: 5,
    });

    renderer.flyingLeaves = [leaf];

    renderer.animate(1000);
    renderer.animate(1020);

    expect(leaf.x).toBeCloseTo(100.4);
    expect(leaf.y).toBeCloseTo(50.2);
    expect(leaf.vy).toBeCloseTo(11.5);
    expect(leaf.rotation).toBeCloseTo(0.04);
  });

  it("should schedule another frame while leaves remain", () => {
    renderer.flyingLeaves.push(
      createFlyingLeaf({
        y: 50,
        vy: 0,
      })
    );

    renderer.animate(1000);

    expect(animation.request).toHaveBeenCalledTimes(1);
    expect(renderer.isAnimating).toBe(true);
  });

  it("should clear the timestamp when no leaves remain", () => {
    renderer.flyingLeaves = [];

    renderer.lastTimestamp = 1000;
    renderer.animate(1100);

    expect(renderer.lastTimestamp).toBeNull();
    expect(renderer.isAnimating).toBe(false);
  });
});

describe("AutumnSurfaceRenderer ground collision", () => {
  let renderer;
  let animation;

  beforeEach(() => {
    animation = createAnimationEnvironment();

    vi.stubGlobal("requestAnimationFrame", animation.request);
    vi.stubGlobal("cancelAnimationFrame", animation.cancel);

    const { canvas } = createCanvas();

    renderer = new AutumnSurfaceRenderer(canvas);
    renderer.resize(400, 300);
  });

  it("should settle a leaf when it crosses the ground", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    const leaf = createFlyingLeaf({
      x: 100,
      y: 292,
      size: 10,
      vy: 100,
      vx: 0,
    });

    renderer.flyingLeaves = [leaf];

    renderer.animate(1000);
    renderer.animate(1050);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 100,
      })
    );

    expect(renderer.activeFlyingLeaves).toBe(0);
  });

  it("should interpolate horizontal position at the exact landing point", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    const leaf = createFlyingLeaf({
      x: 100,
      y: 292,
      size: 10,
      vx: 100,
      vy: 100,
    });

    renderer.flyingLeaves = [leaf];

    renderer.animate(1000);
    renderer.animate(1050);

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        x: expect.any(Number),
      })
    );

    // The crossing is interpolated between the previous and current positions.
    expect(callback.mock.calls[0][0].x).toBeCloseTo(104.5);
  });

  it("should settle a leaf already at ground level", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    renderer.flyingLeaves = [
      createFlyingLeaf({
        x: 100,
        y: 300,
        size: 10,
        vy: 10,
      }),
    ];

    renderer.animate(1000);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(renderer.activeFlyingLeaves).toBe(0);
  });

  it("should expire leaves that fail to reach the ground", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    renderer.flyingLeaves = [
      createFlyingLeaf({
        y: 50,
        vy: 0,
        age: 7.4,
        duration: 2.5,
      }),
    ];

    renderer.animate(1000);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(renderer.activeFlyingLeaves).toBe(0);
  });

  it("should discard leaves outside horizontal bounds", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    renderer.flyingLeaves = [
      createFlyingLeaf({
        x: -20,
        y: 50,
        vx: 0,
        vy: 0,
        size: 10,
      }),
    ];

    renderer.animate(1000);

    expect(callback).not.toHaveBeenCalled();
    expect(renderer.activeFlyingLeaves).toBe(0);
  });

  it("should not settle a leaf moving upward at ground level", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    renderer.flyingLeaves = [
      createFlyingLeaf({
        y: 300,
        vy: -10,
        size: 10,
      }),
    ];

    renderer.animate(1000);

    expect(callback).not.toHaveBeenCalled();
  });
});

describe("AutumnSurfaceRenderer callbacks", () => {
  let renderer;

  beforeEach(() => {
    const { canvas } = createCanvas();

    renderer = new AutumnSurfaceRenderer(canvas);
  });

  it("should set the update callback", () => {
    const callback = vi.fn();

    renderer.setUpdateCallback(callback);

    expect(renderer.onUpdate).toBe(callback);
  });

  it("should allow clearing the update callback", () => {
    renderer.setUpdateCallback(vi.fn());
    renderer.setUpdateCallback(undefined);

    expect(renderer.onUpdate).toBeNull();
  });

  it("should reject invalid update callbacks", () => {
    expect(() =>
      renderer.setUpdateCallback("invalid")
    ).toThrow(TypeError);
  });

  it("should set the leaf settled callback", () => {
    const callback = vi.fn();

    renderer.setLeafSettledCallback(callback);

    expect(renderer.onLeafSettled).toBe(callback);
  });

  it("should allow clearing the leaf settled callback", () => {
    renderer.setLeafSettledCallback(vi.fn());
    renderer.setLeafSettledCallback(undefined);

    expect(renderer.onLeafSettled).toBeNull();
  });

  it("should reject invalid leaf settled callbacks", () => {
    expect(() =>
      renderer.setLeafSettledCallback("invalid")
    ).toThrow(TypeError);
  });

  it("should invoke the update callback when drawing the current frame", () => {
    const callback = vi.fn();

    renderer.setUpdateCallback(callback);

    renderer.drawCurrentFrame();

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("should clear when no update callback exists", () => {
    const clear = vi.spyOn(renderer, "clear");

    renderer.drawCurrentFrame();

    expect(clear).toHaveBeenCalledTimes(1);
  });

  it("should do nothing when drawing the current frame after destruction", () => {
    const callback = vi.fn();

    renderer.setUpdateCallback(callback);
    renderer.destroy();

    renderer.drawCurrentFrame();

    expect(callback).not.toHaveBeenCalled();
  });
});

describe("AutumnSurfaceRenderer destroy", () => {
  let renderer;
  let animation;
  let canvas;
  let context;

  beforeEach(() => {
    animation = createAnimationEnvironment();

    vi.stubGlobal("requestAnimationFrame", animation.request);
    vi.stubGlobal("cancelAnimationFrame", animation.cancel);

    ({ canvas, context } = createCanvas());

    renderer = new AutumnSurfaceRenderer(canvas);
    renderer.resize(400, 300);
  });

  it("should destroy the renderer", () => {
    renderer.flyingLeaves.push(createFlyingLeaf());
    renderer.setUpdateCallback(vi.fn());
    renderer.setLeafSettledCallback(vi.fn());

    renderer.startAnimation();
    renderer.destroy();

    expect(renderer.isDestroyed).toBe(true);
    expect(renderer.canvas).toBeNull();
    expect(renderer.context).toBeNull();
    expect(renderer.width).toBe(0);
    expect(renderer.height).toBe(0);
    expect(renderer.flyingLeaves).toEqual([]);
    expect(renderer.onUpdate).toBeNull();
    expect(renderer.onLeafSettled).toBeNull();
    expect(renderer.isAnimating).toBe(false);
  });

  it("should clear the canvas before releasing references", () => {
    renderer.destroy();

    expect(context.clearRect).toHaveBeenCalledWith(
      0, 0, 400, 300
    );
  });

  it("should cancel a pending animation frame", () => {
    renderer.flyingLeaves.push(createFlyingLeaf());
    renderer.startAnimation();

    const id = renderer.animationId;

    renderer.destroy();

    expect(animation.cancel).toHaveBeenCalledWith(id);
  });

  it("should be safe to destroy more than once", () => {
    renderer.destroy();

    expect(() => renderer.destroy()).not.toThrow();
  });

  it("should ignore drawing after destruction", () => {
    renderer.destroy();

    expect(() =>
      renderer.drawCurrentFrame()
    ).not.toThrow();
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
