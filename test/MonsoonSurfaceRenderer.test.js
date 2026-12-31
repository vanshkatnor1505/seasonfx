
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import MonsoonSurfaceRenderer from "../src/seasons/MonsoonSurfaceRenderer.js";

function createContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),

    save: vi.fn(),
    restore: vi.fn(),

    beginPath: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),

    stroke: vi.fn(),
    fill: vi.fn(),

    globalAlpha: 1,
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 1,
  };
}

function createCanvas(context = createContext()) {
  return {
    width: 0,
    height: 0,

    style: {
      width: "",
      height: "",
    },

    getContext: vi.fn(() => context),

    context,
  };
}

function createImpact(overrides = {}) {
  return {
    x: 100,
    y: 50,
    size: 2,
    opacity: 0.7,
    color: "#DCEAF4",
    velocityX: 10,
    velocityY: 600,
    depth: 1,
    ...overrides,
  };
}

describe("MonsoonSurfaceRenderer constructor", () => {
  it("creates a renderer with a valid canvas", () => {
    const canvas = createCanvas();

    const renderer = new MonsoonSurfaceRenderer(canvas);

    expect(renderer.canvas).toBe(canvas);
    expect(renderer.context).toBe(canvas.context);
    expect(renderer.impacts).toEqual([]);
    expect(renderer.destroyed).toBe(false);
  });

  it("uses the default maximum impact count", () => {
    const renderer = new MonsoonSurfaceRenderer(
      createCanvas(),
    );

    expect(renderer.maxImpacts).toBe(60);
  });

  it("accepts a custom maximum impact count", () => {
    const renderer = new MonsoonSurfaceRenderer(
      createCanvas(),
      { maxImpacts: 20 },
    );

    expect(renderer.maxImpacts).toBe(20);
  });

  it("requests a 2D rendering context", () => {
    const canvas = createCanvas();

    new MonsoonSurfaceRenderer(canvas);

    expect(canvas.getContext).toHaveBeenCalledWith("2d");
  });

  it("rejects an invalid canvas", () => {
    expect(
      () => new MonsoonSurfaceRenderer(null),
    ).toThrow(TypeError);

    expect(
      () => new MonsoonSurfaceRenderer({}),
    ).toThrow(TypeError);
  });

  it("rejects invalid maximum impact counts", () => {
    for (const maxImpacts of [0, -1, 1.5, NaN, Infinity]) {
      expect(
        () =>
          new MonsoonSurfaceRenderer(createCanvas(), {
            maxImpacts,
          }),
      ).toThrow(RangeError);
    }
  });

  it("throws when the rendering context is unavailable", () => {
    const canvas = {
      getContext: vi.fn(() => null),
    };

    expect(
      () => new MonsoonSurfaceRenderer(canvas),
    ).toThrow("Unable to create canvas rendering context");
  });
});

describe("MonsoonSurfaceRenderer resize", () => {
  let renderer;
  let canvas;
  let context;

  beforeEach(() => {
    context = createContext();
    canvas = createCanvas(context);

    renderer = new MonsoonSurfaceRenderer(canvas);

    vi.stubGlobal("window", {
      devicePixelRatio: 2,
    });
  });

  it("sets logical canvas dimensions", () => {
    renderer.resize(800, 600);

    expect(renderer.width).toBe(800);
    expect(renderer.height).toBe(600);
  });

  it("scales physical canvas dimensions by pixel ratio", () => {
    renderer.resize(800, 600);

    expect(canvas.width).toBe(1600);
    expect(canvas.height).toBe(1200);
  });

  it("limits pixel ratio to two", () => {
    vi.stubGlobal("window", {
      devicePixelRatio: 3,
    });

    renderer.resize(400, 300);

    expect(renderer.pixelRatio).toBe(2);
    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(600);
  });

  it("uses a pixel ratio of one when devicePixelRatio is unavailable", () => {
    vi.stubGlobal("window", {});

    renderer.resize(400, 300);

    expect(renderer.pixelRatio).toBe(1);
    expect(canvas.width).toBe(400);
    expect(canvas.height).toBe(300);
  });

  it("sets CSS dimensions", () => {
    renderer.resize(800, 600);

    expect(canvas.style.width).toBe("800px");
    expect(canvas.style.height).toBe("600px");
  });

  it("sets the canvas transform", () => {
    renderer.resize(800, 600);

    expect(context.setTransform).toHaveBeenCalledWith(
      2,
      0,
      0,
      2,
      0,
      0,
    );
  });

  it("clears the canvas after resizing", () => {
    renderer.resize(800, 600);

    expect(context.clearRect).toHaveBeenCalledWith(
      0,
      0,
      800,
      600,
    );
  });

  it("rejects invalid dimensions", () => {
    expect(() => renderer.resize(0, 600)).toThrow(RangeError);
    expect(() => renderer.resize(800, 0)).toThrow(RangeError);
    expect(() => renderer.resize(-1, 600)).toThrow(RangeError);
    expect(() => renderer.resize(800, NaN)).toThrow(RangeError);
    expect(() => renderer.resize(Infinity, 600)).toThrow(RangeError);
  });

  it("does nothing when resizing after destruction", () => {
    renderer.destroy();

    expect(() => renderer.resize(800, 600)).not.toThrow();
  });
});

describe("MonsoonSurfaceRenderer impact management", () => {
  let renderer;

  beforeEach(() => {
    renderer = new MonsoonSurfaceRenderer(createCanvas());

    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(() => 1),
    );

    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });

  it("adds a valid impact", () => {
    renderer.addImpact(createImpact());

    expect(renderer.activeImpacts).toBe(1);
  });

  it("stores impact coordinates", () => {
    renderer.addImpact(
      createImpact({
        x: 120,
        y: 80,
      }),
    );

    expect(renderer.impacts[0]).toMatchObject({
      x: 120,
      y: 80,
    });
  });

  it("normalizes impact properties", () => {
    renderer.addImpact(
      createImpact({
        size: -5,
        opacity: 2,
        depth: 5,
      }),
    );

    expect(renderer.impacts[0]).toMatchObject({
      size: 0.5,
      opacity: 1,
      depth: 1.5,
      age: 0,
      duration: 0.55,
    });
  });

  it("uses default values for invalid optional properties", () => {
    renderer.addImpact(
      createImpact({
        size: NaN,
        opacity: Infinity,
        color: null,
        velocityX: NaN,
        velocityY: Infinity,
        depth: NaN,
      }),
    );

    expect(renderer.impacts[0]).toMatchObject({
      size: 2,
      opacity: 0.7,
      color: "#DCEAF4",
      velocityX: 0,
      velocityY: 0,
      depth: 1,
    });
  });

  it("clamps negative size to its minimum", () => {
    renderer.addImpact(
      createImpact({ size: -10 }),
    );

    expect(renderer.impacts[0].size).toBe(0.5);
  });

  it("clamps opacity to zero and one", () => {
    renderer.addImpact(
      createImpact({ opacity: -1 }),
    );

    expect(renderer.impacts[0].opacity).toBe(0);

    renderer.addImpact(
      createImpact({ opacity: 3 }),
    );

    expect(renderer.impacts[1].opacity).toBe(1);
  });

  it("clamps depth to its supported range", () => {
    renderer.addImpact(
      createImpact({ depth: 0.1 }),
    );

    expect(renderer.impacts[0].depth).toBe(0.3);

    renderer.addImpact(
      createImpact({ depth: 2 }),
    );

    expect(renderer.impacts[1].depth).toBe(1.5);
  });

  it("ignores missing impacts", () => {
    renderer.addImpact(null);
    renderer.addImpact(undefined);

    expect(renderer.activeImpacts).toBe(0);
  });

  it("ignores impacts with invalid coordinates", () => {
    renderer.addImpact(
      createImpact({ x: NaN }),
    );

    renderer.addImpact(
      createImpact({ y: Infinity }),
    );

    expect(renderer.activeImpacts).toBe(0);
  });

  it("keeps the newest impacts when the maximum is reached", () => {
    renderer = new MonsoonSurfaceRenderer(
      createCanvas(),
      { maxImpacts: 2 },
    );

    renderer.addImpact(createImpact({ x: 10 }));
    renderer.addImpact(createImpact({ x: 20 }));
    renderer.addImpact(createImpact({ x: 30 }));

    expect(renderer.activeImpacts).toBe(2);
    expect(renderer.impacts.map((impact) => impact.x)).toEqual([
      20,
      30,
    ]);
  });

  it("does not add impacts after destruction", () => {
    renderer.destroy();

    renderer.addImpact(createImpact());

    expect(renderer.activeImpacts).toBe(0);
  });
});

describe("MonsoonSurfaceRenderer animation scheduling", () => {
  let renderer;
  let callbacks;
  let nextId;

  beforeEach(() => {
    callbacks = new Map();
    nextId = 1;

    vi.stubGlobal("requestAnimationFrame", vi.fn((callback) => {
      const id = nextId++;
      callbacks.set(id, callback);
      return id;
    }));

    vi.stubGlobal("cancelAnimationFrame", vi.fn((id) => {
      callbacks.delete(id);
    }));

    renderer = new MonsoonSurfaceRenderer(createCanvas());
  });

  function runFrame(timestamp, id = renderer.animationId) {
    const callback = callbacks.get(id);

    expect(callback).toBeTypeOf("function");

    callbacks.delete(id);
    callback(timestamp);
  }

  it("starts animation when an impact is added", () => {
    renderer.addImpact(createImpact());

    expect(requestAnimationFrame).toHaveBeenCalledOnce();
    expect(renderer.animationId).not.toBeNull();
  });

  it("does not schedule duplicate animation loops", () => {
    renderer.addImpact(createImpact());
    const firstId = renderer.animationId;

    renderer.startAnimation();

    expect(renderer.animationId).toBe(firstId);
    expect(requestAnimationFrame).toHaveBeenCalledOnce();
  });

  it("does not start animation without impacts", () => {
    renderer.startAnimation();

    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it("resets the previous timestamp when starting a new loop", () => {
    renderer.lastTimestamp = 100;

    renderer.addImpact(createImpact());

    expect(renderer.lastTimestamp).toBeNull();
  });

  it("clears the animation ID at the beginning of a frame", () => {
    renderer.addImpact(createImpact());

    runFrame(1000);

    expect(renderer.animationId).not.toBeNull();
    expect(renderer.animationId).not.toBe(1);
  });

  it("uses zero delta time on the first frame", () => {
    renderer.addImpact(createImpact());

    const impact = renderer.impacts[0];

    runFrame(1000);

    expect(impact.age).toBe(0);
    expect(renderer.lastTimestamp).toBe(1000);
  });

  it("advances impact age using frame timestamps", () => {
    renderer.addImpact(createImpact());

    const impact = renderer.impacts[0];

    runFrame(1000);
    runFrame(1020);

    expect(impact.age).toBeCloseTo(0.02);
  });

  it("caps animation delta time at 0.05 seconds", () => {
    renderer.addImpact(createImpact());

    const impact = renderer.impacts[0];

    runFrame(1000);
    runFrame(1200);

    expect(impact.age).toBeCloseTo(0.05);
  });

  it("removes impacts after their duration expires", () => {
    renderer.addImpact(createImpact());

    runFrame(1000);
    runFrame(1600);
    runFrame(1650);
    runFrame(1700);
    runFrame(1750);
    runFrame(1800);
    runFrame(1850);
    runFrame(1900);
    runFrame(1950);
    runFrame(2000);
    runFrame(2050);
    runFrame(2100);
    runFrame(2150);
  

    expect(renderer.activeImpacts).toBe(0);
    expect(renderer.lastTimestamp).toBeNull();
    expect(renderer.animationId).toBeNull();
  });

  it("schedules another frame while impacts remain active", () => {
    renderer.addImpact(createImpact());

    runFrame(1000);

    expect(renderer.activeImpacts).toBe(1);
    expect(renderer.animationId).not.toBeNull();
  });

  it("clears and renders each animation frame", () => {
    renderer.resize(800, 600);

    const clearSpy = vi.spyOn(renderer, "clear");
    const drawSpy = vi.spyOn(renderer, "drawImpact");

    renderer.addImpact(createImpact());

    runFrame(1000);

    expect(clearSpy).toHaveBeenCalledOnce();
    expect(drawSpy).toHaveBeenCalledOnce();
  });

  it("does not continue animation after destruction", () => {
    renderer.addImpact(createImpact());

    const id = renderer.animationId;

    renderer.destroy();

    const callback = callbacks.get(id);

    expect(callback).toBeUndefined();
    expect(cancelAnimationFrame).toHaveBeenCalledWith(id);
  });
});

describe("MonsoonSurfaceRenderer drawing", () => {
  let renderer;
  let context;

  beforeEach(() => {
    context = createContext();

    renderer = new MonsoonSurfaceRenderer(
      createCanvas(context),
    );
  });

  it("draws a primary water ripple", () => {
    renderer.drawImpact(
      {
        ...createImpact(),
        age: 0,
        duration: 0.55,
      },
    );

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.beginPath).toHaveBeenCalled();
    expect(context.ellipse).toHaveBeenCalled();
    expect(context.stroke).toHaveBeenCalled();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("draws a secondary ripple after the initial delay", () => {
    renderer.drawImpact({
      ...createImpact(),
      age: 0.2,
      duration: 0.55,
    });

    expect(context.ellipse).toHaveBeenCalledTimes(2);
  });

  it("does not draw a secondary ripple before its delay", () => {
    renderer.drawImpact({
      ...createImpact(),
      age: 0.05,
      duration: 0.55,
    });

    expect(context.ellipse).toHaveBeenCalledOnce();
  });

  it("draws the bright highlight during the initial phase", () => {
    renderer.drawImpact({
      ...createImpact(),
      age: 0.05,
      duration: 0.55,
    });

    expect(context.arc).toHaveBeenCalled();
    expect(context.fill).toHaveBeenCalled();
  });

  it("does not draw the bright highlight after its initial phase", () => {
    renderer.drawImpact({
      ...createImpact(),
      age: 0.2,
      duration: 0.55,
    });

    expect(context.arc).toHaveBeenCalledTimes(3);
  });

  it("draws splash droplets", () => {
    renderer.drawSplashDroplets(
      {
        ...createImpact(),
        age: 0.1,
        duration: 0.55,
      },
      0.2,
      0.8,
    );

    expect(context.arc).toHaveBeenCalledTimes(3);
    expect(context.fill).toHaveBeenCalledTimes(3);
  });

  it("skips droplets with negligible opacity", () => {
    renderer.drawSplashDroplets(
      {
        ...createImpact(),
        opacity: 0.001,
        age: 0.1,
      },
      0.2,
      0.5,
    );

    expect(context.arc).not.toHaveBeenCalled();
    expect(context.fill).not.toHaveBeenCalled();
  });

  it("uses particle depth when calculating ripple dimensions", () => {
    renderer.drawImpact({
      ...createImpact({
        depth: 1.5,
      }),
      age: 0,
      duration: 0.55,
    });

    expect(context.ellipse).toHaveBeenCalledWith(
      100,
      50,
      2,
      0.7,
      0,
      0,
      Math.PI * 2,
    );
  });
});

describe("MonsoonSurfaceRenderer clear and destroy", () => {
  let renderer;
  let canvas;
  let context;

  beforeEach(() => {
    context = createContext();
    canvas = createCanvas(context);

    renderer = new MonsoonSurfaceRenderer(canvas);
    renderer.resize(800, 600);

    context.clearRect.mockClear();
  });

  it("clears the canvas using logical dimensions", () => {
    renderer.clear();

    expect(context.clearRect).toHaveBeenCalledWith(
      0,
      0,
      800,
      600,
    );
  });

  it("does nothing when the rendering context is unavailable", () => {
    renderer.context = null;

    expect(() => renderer.clear()).not.toThrow();
  });

  it("cancels an active animation during destruction", () => {
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 42));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    renderer.addImpact(createImpact());

    renderer.destroy();

    expect(cancelAnimationFrame).toHaveBeenCalledWith(42);
  });

  it("clears all active impacts during destruction", () => {
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 42));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    renderer.addImpact(createImpact());
    renderer.addImpact(createImpact());

    renderer.destroy();

    expect(renderer.activeImpacts).toBe(0);
  });

  it("clears the canvas during destruction", () => {
    renderer.destroy();

    expect(context.clearRect).toHaveBeenCalledWith(
      0,
      0,
      800,
      600,
    );
  });

  it("releases canvas and context references", () => {
    renderer.destroy();

    expect(renderer.canvas).toBeNull();
    expect(renderer.context).toBeNull();
  });

  it("resets the animation timestamp", () => {
    renderer.lastTimestamp = 1000;

    renderer.destroy();

    expect(renderer.lastTimestamp).toBeNull();
  });

  it("allows destroy to be called repeatedly", () => {
    renderer.destroy();

    expect(() => renderer.destroy()).not.toThrow();
  });

  it("does not cancel an animation when none is active", () => {
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    renderer.destroy();

    expect(cancelAnimationFrame).not.toHaveBeenCalled();
  });
});

describe("MonsoonSurfaceRenderer activeImpacts", () => {
  it("returns the current number of active impacts", () => {
    const renderer = new MonsoonSurfaceRenderer(
      createCanvas(),
    );

    renderer.addImpact(createImpact());
    renderer.addImpact(createImpact());

    expect(renderer.activeImpacts).toBe(2);
  });

  it("returns zero after all impacts are removed", () => {
    const renderer = new MonsoonSurfaceRenderer(
      createCanvas(),
    );

    renderer.addImpact(createImpact());

    renderer.impacts.length = 0;

    expect(renderer.activeImpacts).toBe(0);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
