
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("../src/seasons/SunRayRenderer.js", () => ({
  SunRayRenderer: vi.fn(class SunRayRendererMock {
    constructor(options) {
      this.options = options;
      this.resize = vi.fn();
      this.update = vi.fn();
      this.render = vi.fn();
      this.setIntensity = vi.fn();
      this.setSpeed = vi.fn();
      this.setColor = vi.fn();
      this.destroy = vi.fn();
    }
  }),
}));

import { SunRayRenderer } from "../src/seasons/SunRayRenderer.js";
import { SunRayEffect } from "../src/seasons/SunRayEffect.js";

function createCanvas({
  width = 800,
  height = 600,
  bounds,
  context = {},
} = {}) {
  const canvasContext = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    ...context,
  };

  const canvas = {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    style: {},
    getContext: vi.fn(() => canvasContext),
    getBoundingClientRect: vi.fn(() =>
      bounds ?? { width, height },
    ),
  };

  return { canvas, context: canvasContext };
}

describe("SunRayEffect constructor", () => {
  it("creates an effect instance", () => {
    const { canvas } = createCanvas();

    const effect = new SunRayEffect({ canvas });

    expect(effect).toBeInstanceOf(SunRayEffect);
    expect(effect.canvas).toBe(canvas);
  });

  it("initializes the 2D canvas context", () => {
    const { canvas, context } = createCanvas();

    const effect = new SunRayEffect({ canvas });

    expect(canvas.getContext).toHaveBeenCalledWith("2d");
    expect(effect.context).toBe(context);
  });

  it("uses default configuration", () => {
    const { canvas } = createCanvas();

    new SunRayEffect({ canvas });

    expect(SunRayRenderer).toHaveBeenCalledWith({
      random: Math.random,
      rayCount: 7,
      color: "#FFD477",
      intensity: 0.65,
      speed: 1,
    });
  });

  it("passes custom configuration to SunRayRenderer", () => {
    const { canvas } = createCanvas();
    const random = vi.fn();

    new SunRayEffect({
      canvas,
      rayCount: 12,
      color: "#FFAA33",
      intensity: 0.9,
      speed: 2,
      random,
    });

    expect(SunRayRenderer).toHaveBeenCalledWith({
      random,
      rayCount: 12,
      color: "#FFAA33",
      intensity: 0.9,
      speed: 2,
    });
  });

  it("rejects a missing canvas", () => {
    expect(() => new SunRayEffect()).toThrow(TypeError);
    expect(() => new SunRayEffect({ canvas: null })).toThrow(
      TypeError,
    );
  });

  it("rejects an invalid pixel ratio", () => {
    const { canvas } = createCanvas();

    for (const pixelRatio of [0, -1, NaN, Infinity, -Infinity]) {
      expect(
        () => new SunRayEffect({ canvas, pixelRatio }),
      ).toThrow(RangeError);
    }
  });

  it("rejects a canvas without a 2D context", () => {
    const { canvas } = createCanvas();
    canvas.getContext.mockReturnValue(null);

    expect(() => new SunRayEffect({ canvas })).toThrow(
      "Unable to acquire 2D canvas context",
    );
  });

  it("uses the supplied pixel ratio", () => {
    const { canvas } = createCanvas();

    const effect = new SunRayEffect({
      canvas,
      pixelRatio: 1.5,
    });

    expect(effect.pixelRatio).toBe(1.5);
  });

  it("initializes dimensions from canvas bounds", () => {
    const { canvas } = createCanvas({
      width: 800,
      height: 600,
      bounds: { width: 500, height: 350 },
    });

    const effect = new SunRayEffect({ canvas });

    expect(effect.width).toBe(500);
    expect(effect.height).toBe(350);
  });

  it("uses canvas client dimensions when bounds are zero", () => {
    const { canvas } = createCanvas({
      width: 800,
      height: 600,
      bounds: { width: 0, height: 0 },
    });

    canvas.clientWidth = 400;
    canvas.clientHeight = 300;

    const effect = new SunRayEffect({ canvas });

    expect(effect.width).toBe(400);
    expect(effect.height).toBe(300);
  });

  it("falls back to canvas dimensions when bounds and client dimensions are unavailable", () => {
    const { canvas } = createCanvas({
      width: 800,
      height: 600,
      bounds: { width: 0, height: 0 },
    });

    canvas.clientWidth = 0;
    canvas.clientHeight = 0;

    const effect = new SunRayEffect({ canvas });

    expect(effect.width).toBe(800);
    expect(effect.height).toBe(600);
  });

  it("initializes canvas size and renderer during construction", () => {
    const { canvas, context } = createCanvas({
      width: 400,
      height: 300,
    });

    const effect = new SunRayEffect({
      canvas,
      pixelRatio: 2,
    });

    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(600);

    expect(canvas.style.width).toBe("400px");
    expect(canvas.style.height).toBe("300px");

    expect(context.setTransform).toHaveBeenCalledWith(
      2,
      0,
      0,
      2,
      0,
      0,
    );

    expect(effect.renderer.resize).toHaveBeenCalledWith(
      400,
      300,
    );
  });
});

describe("SunRayEffect.getCanvasSize", () => {
  it("returns the current canvas dimensions", () => {
    const { canvas } = createCanvas({
      bounds: { width: 640, height: 480 },
    });

    const effect = new SunRayEffect({ canvas });

    expect(effect.getCanvasSize()).toEqual({
      width: 640,
      height: 480,
    });
  });

  it("works when getBoundingClientRect is unavailable", () => {
    const { canvas } = createCanvas();

    canvas.getBoundingClientRect = undefined;
    canvas.clientWidth = 320;
    canvas.clientHeight = 240;

    const effect = new SunRayEffect({ canvas });

    expect(effect.getCanvasSize()).toEqual({
      width: 320,
      height: 240,
    });
  });
});

describe("SunRayEffect.resize", () => {
  let effect;
  let canvas;
  let context;

  beforeEach(() => {
    ({ canvas, context } = createCanvas());

    effect = new SunRayEffect({
      canvas,
      pixelRatio: 2,
    });
  });

  it("updates logical dimensions", () => {
    effect.resize(500, 350);

    expect(effect.width).toBe(500);
    expect(effect.height).toBe(350);
  });

  it("updates physical canvas dimensions using pixel ratio", () => {
    effect.resize(500, 350);

    expect(canvas.width).toBe(1000);
    expect(canvas.height).toBe(700);
  });

  it("rounds physical canvas dimensions", () => {
    effect.resize(100.25, 50.25);

    expect(canvas.width).toBe(201);
    expect(canvas.height).toBe(101);
  });

  it("updates CSS canvas dimensions", () => {
    effect.resize(500, 350);

    expect(canvas.style.width).toBe("500px");
    expect(canvas.style.height).toBe("350px");
  });

  it("updates the canvas transform", () => {
    effect.resize(500, 350);

    expect(context.setTransform).toHaveBeenLastCalledWith(
      2,
      0,
      0,
      2,
      0,
      0,
    );
  });

  it("resizes the renderer", () => {
    effect.resize(500, 350);

    expect(effect.renderer.resize).toHaveBeenLastCalledWith(
      500,
      350,
    );
  });

  it("renders after resizing", () => {
    effect.renderer.render.mockClear();
    context.clearRect.mockClear();

    effect.resize(500, 350);

    expect(context.clearRect).toHaveBeenCalledWith(
      0,
      0,
      500,
      350,
    );
    expect(effect.renderer.render).toHaveBeenCalledOnce();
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
  ])("rejects invalid dimensions (%s, %s)", (width, height) => {
    expect(() => effect.resize(width, height)).toThrow(
      RangeError,
    );
  });

  it("rejects resizing after destruction", () => {
    effect.destroy();

    expect(() => effect.resize(500, 350)).toThrow(
      "SunRayEffect has been destroyed",
    );
  });
});

describe("SunRayEffect.update", () => {
  let effect;

  beforeEach(() => {
    const { canvas } = createCanvas();
    effect = new SunRayEffect({ canvas });
  });

  it("updates the renderer", () => {
    effect.update(0.016);

    expect(effect.renderer.update).toHaveBeenCalledWith(0.016);
  });

  it("accepts zero delta time", () => {
    expect(() => effect.update(0)).not.toThrow();

    expect(effect.renderer.update).toHaveBeenCalledWith(0);
  });

  it.each([-0.01, NaN, Infinity, -Infinity])(
    "rejects invalid delta time: %s",
    (deltaTime) => {
      expect(() => effect.update(deltaTime)).toThrow(
        RangeError,
      );
    },
  );

  it("rejects updates after destruction", () => {
    effect.destroy();

    expect(() => effect.update(0.016)).toThrow(
      "SunRayEffect has been destroyed",
    );
  });
});

describe("SunRayEffect.render", () => {
  it("clears the canvas and renders the rays", () => {
    const { canvas, context } = createCanvas();
    const effect = new SunRayEffect({ canvas });

    effect.renderer.render.mockClear();
    context.clearRect.mockClear();

    effect.render();

    expect(context.clearRect).toHaveBeenCalledWith(
      0,
      0,
      effect.width,
      effect.height,
    );

    expect(effect.renderer.render).toHaveBeenCalledWith(context);
  });

  it("does nothing after destruction", () => {
    const { canvas, context } = createCanvas();
    const effect = new SunRayEffect({ canvas });

    effect.destroy();

    context.clearRect.mockClear();
    effect.renderer.render.mockClear();

    effect.render();

    expect(context.clearRect).not.toHaveBeenCalled();
    expect(effect.renderer.render).not.toHaveBeenCalled();
  });
});

describe("SunRayEffect animation lifecycle", () => {
  let effect;
  let canvas;

  beforeEach(() => {
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(() => 101),
    );

    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    ({ canvas } = createCanvas());
    effect = new SunRayEffect({ canvas });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts the animation", () => {
    effect.start();

    expect(effect.isRunning).toBe(true);
    expect(effect.isPaused).toBe(false);
    expect(requestAnimationFrame).toHaveBeenCalledWith(
      effect.frame,
    );
  });

  it("does not schedule duplicate animation frames when already running", () => {
    effect.start();
    effect.start();

    expect(requestAnimationFrame).toHaveBeenCalledOnce();
  });

  it("resets previous time when starting", () => {
    effect.previousTime = 500;

    effect.start();

    expect(effect.previousTime).toBeNull();
  });

  it("updates and renders during a frame", () => {
    effect.start();

    effect.update = vi.fn();
    effect.render = vi.fn();

    effect.frame(1000);

    expect(effect.update).toHaveBeenCalledWith(0);
    expect(effect.render).toHaveBeenCalledOnce();
  });

  it("calculates frame delta time in seconds", () => {
    effect.start();

    effect.frame(1000);
    effect.update = vi.fn();

    effect.frame(1020);

    expect(effect.update).toHaveBeenCalledWith(0.02);
  });

  it("caps frame delta time at 0.05 seconds", () => {
    effect.start();

    effect.frame(1000);
    effect.update = vi.fn();

    effect.frame(1200);

    expect(effect.update).toHaveBeenCalledWith(0.05);
  });

  it("clamps negative frame delta time to zero", () => {
    effect.start();

    effect.frame(1000);
    effect.update = vi.fn();

    effect.frame(900);

    expect(effect.update).toHaveBeenCalledWith(0);
  });

  it("schedules the next frame after updating", () => {
    effect.start();

    requestAnimationFrame.mockClear();

    effect.frame(1000);

    expect(requestAnimationFrame).toHaveBeenCalledWith(
      effect.frame,
    );
  });

  it("does not update when stopped", () => {
    effect.start();
    effect.stop();

    effect.update = vi.fn();
    effect.render = vi.fn();

    effect.frame(1000);

    expect(effect.update).not.toHaveBeenCalled();
    expect(effect.render).not.toHaveBeenCalled();
  });

  it("does not update when paused", () => {
    effect.start();
    effect.pause();

    effect.update = vi.fn();
    effect.render = vi.fn();

    effect.frame(1000);

    expect(effect.update).not.toHaveBeenCalled();
    expect(effect.render).not.toHaveBeenCalled();
  });

  it("pauses the animation", () => {
    effect.start();
    effect.pause();

    expect(effect.isRunning).toBe(true);
    expect(effect.isPaused).toBe(true);
    expect(cancelAnimationFrame).toHaveBeenCalledWith(101);
    expect(effect.animationFrame).toBeNull();
    expect(effect.previousTime).toBeNull();
  });

  it("does nothing when pausing an inactive effect", () => {
    effect.pause();

    expect(cancelAnimationFrame).not.toHaveBeenCalled();
  });

  it("resumes a paused animation", () => {
    effect.start();
    effect.pause();
    requestAnimationFrame.mockClear();

    effect.resume();

    expect(effect.isRunning).toBe(true);
    expect(effect.isPaused).toBe(false);
    expect(requestAnimationFrame).toHaveBeenCalledWith(
      effect.frame,
    );
  });

  it("does nothing when resuming an animation that is not paused", () => {
    effect.start();
    requestAnimationFrame.mockClear();

    effect.resume();

    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it("stops the animation", () => {
    effect.start();
    effect.stop();

    expect(effect.isRunning).toBe(false);
    expect(effect.isPaused).toBe(false);
    expect(cancelAnimationFrame).toHaveBeenCalledWith(101);
    expect(effect.animationFrame).toBeNull();
    expect(effect.previousTime).toBeNull();
  });

  it("can stop an effect that has not started", () => {
    expect(() => effect.stop()).not.toThrow();

    expect(effect.isRunning).toBe(false);
  });

  it("does not schedule frames after destruction", () => {
    effect.start();
    effect.destroy();

    requestAnimationFrame.mockClear();

    effect.frame(1000);

    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it("does not resume after destruction", () => {
    effect.start();
    effect.pause();
    effect.destroy();

    expect(() => effect.resume()).toThrow(
      "SunRayEffect has been destroyed",
    );
  });
});

describe("SunRayEffect configuration methods", () => {
  let effect;

  beforeEach(() => {
    const { canvas } = createCanvas();
    effect = new SunRayEffect({ canvas });
  });

  it("updates intensity and renders", () => {
    effect.renderer.setIntensity.mockClear();
    effect.renderer.render.mockClear();

    effect.setIntensity(0.8);

    expect(effect.renderer.setIntensity).toHaveBeenCalledWith(0.8);
    expect(effect.renderer.render).toHaveBeenCalledOnce();
  });

  it("updates speed", () => {
    effect.setSpeed(1.5);

    expect(effect.renderer.setSpeed).toHaveBeenCalledWith(1.5);
  });

  it("updates color and renders", () => {
    effect.renderer.setColor.mockClear();
    effect.renderer.render.mockClear();

    effect.setColor("#FFAA33");

    expect(effect.renderer.setColor).toHaveBeenCalledWith(
      "#FFAA33",
    );
    expect(effect.renderer.render).toHaveBeenCalledOnce();
  });

  it("rejects configuration changes after destruction", () => {
    effect.destroy();

    expect(() => effect.setIntensity(0.5)).toThrow(
      "SunRayEffect has been destroyed",
    );

    expect(() => effect.setSpeed(2)).toThrow(
      "SunRayEffect has been destroyed",
    );

    expect(() => effect.setColor("#FFFFFF")).toThrow(
      "SunRayEffect has been destroyed",
    );
  });
});

describe("SunRayEffect.destroy", () => {
  it("stops animation and destroys the renderer", () => {
    const { canvas, context } = createCanvas();
    const effect = new SunRayEffect({ canvas });

    effect.start();
    effect.destroy();

    expect(effect.isDestroyed).toBe(true);
    expect(effect.isRunning).toBe(false);
    expect(effect.renderer.destroy).toHaveBeenCalledOnce();

    expect(context.clearRect).toHaveBeenLastCalledWith(
      0,
      0,
      effect.width,
      effect.height,
    );
  });

  it("can be called more than once", () => {
    const { canvas } = createCanvas();
    const effect = new SunRayEffect({ canvas });

    effect.destroy();
    effect.destroy();

    expect(effect.renderer.destroy).toHaveBeenCalledOnce();
    expect(effect.isDestroyed).toBe(true);
  });

  it("clears the canvas during destruction", () => {
    const { canvas, context } = createCanvas();
    const effect = new SunRayEffect({ canvas });

    context.clearRect.mockClear();

    effect.destroy();

    expect(context.clearRect).toHaveBeenCalledWith(
      0,
      0,
      effect.width,
      effect.height,
    );
  });
});
