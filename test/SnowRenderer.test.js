
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SnowRenderer } from "../src/seasons/SnowRenderer.js";

function createContext() {
  const gradient = {
    addColorStop: vi.fn(),
  };

  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    createLinearGradient: vi.fn(() => gradient),
    fill: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),

    gradient,
    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "",
    lineJoin: "",
  };
}

function createCanvas(context = createContext()) {
  return {
    width: 0,
    height: 0,
    style: {},
    getContext: vi.fn(() => context),
    context,
  };
}

function createAccumulator({
  profile = [2, 4, 6, 4, 2],
  resolution = 4,
  maxHeight = 18,
  isEmpty = false,
} = {}) {
  return {
    resolution,
    maxHeight,
    isEmpty,
    getProfile: vi.fn(() => profile),
  };
}

describe("SnowRenderer", () => {
  let canvas;
  let context;
  let renderer;

  beforeEach(() => {
    context = createContext();
    canvas = createCanvas(context);
    renderer = new SnowRenderer(canvas, {
      pixelRatio: 2,
    });
  });

  describe("constructor", () => {
    it("requires a valid canvas element", () => {
      expect(() => new SnowRenderer()).toThrow(TypeError);
      expect(() => new SnowRenderer({})).toThrow(TypeError);
    });

    it("requests a 2D rendering context", () => {
      expect(canvas.getContext).toHaveBeenCalledWith("2d");
    });

    it("rejects an unavailable rendering context", () => {
      const invalidCanvas = {
        getContext: vi.fn(() => null),
      };

      expect(
        () => new SnowRenderer(invalidCanvas),
      ).toThrow("Unable to create 2D canvas context");
    });

    it("uses the supplied pixel ratio", () => {
      expect(renderer.pixelRatio).toBe(2);
    });

    it("uses devicePixelRatio when no custom ratio is supplied", () => {
      const originalPixelRatio = globalThis.devicePixelRatio;

      try {
        globalThis.devicePixelRatio = 3;

        const customRenderer = new SnowRenderer(canvas);

        expect(customRenderer.pixelRatio).toBe(3);
      } finally {
        if (originalPixelRatio === undefined) {
          delete globalThis.devicePixelRatio;
        } else {
          globalThis.devicePixelRatio = originalPixelRatio;
        }
      }
    });

    it("falls back to pixel ratio 1 when devicePixelRatio is unavailable", () => {
      const originalPixelRatio = globalThis.devicePixelRatio;

      try {
        delete globalThis.devicePixelRatio;

        const customRenderer = new SnowRenderer(canvas);

        expect(customRenderer.pixelRatio).toBe(1);
      } finally {
        if (originalPixelRatio === undefined) {
          delete globalThis.devicePixelRatio;
        } else {
          globalThis.devicePixelRatio = originalPixelRatio;
        }
      }
    });

    it("rejects invalid pixel ratios", () => {
      for (const pixelRatio of [0, -1, NaN, Infinity, -Infinity]) {
        expect(
          () => new SnowRenderer(canvas, { pixelRatio }),
        ).toThrow(RangeError);
      }
    });

    it("initializes logical dimensions to zero", () => {
      expect(renderer.width).toBe(0);
      expect(renderer.height).toBe(0);
    });
  });

  describe("resize", () => {
    it("updates logical canvas dimensions", () => {
      renderer.resize(400, 300);

      expect(renderer.width).toBe(400);
      expect(renderer.height).toBe(300);
    });

    it("scales physical canvas dimensions by pixel ratio", () => {
      renderer.resize(400, 300);

      expect(canvas.width).toBe(800);
      expect(canvas.height).toBe(600);
    });

    it("sets CSS dimensions using logical pixels", () => {
      renderer.resize(400, 300);

      expect(canvas.style.width).toBe("400px");
      expect(canvas.style.height).toBe("300px");
    });

    it("applies the pixel ratio transform", () => {
      renderer.resize(400, 300);

      expect(context.setTransform).toHaveBeenCalledWith(
        2,
        0,
        0,
        2,
        0,
        0,
      );
    });

    it("rounds physical canvas dimensions", () => {
      renderer.resize(100.4, 50.4);

      expect(canvas.width).toBe(201);
      expect(canvas.height).toBe(101);
    });

    it("rejects invalid dimensions", () => {
      const invalidDimensions = [
        [0, 100],
        [100, 0],
        [-1, 100],
        [100, -1],
        [NaN, 100],
        [100, NaN],
        [Infinity, 100],
        [100, Infinity],
      ];

      for (const [width, height] of invalidDimensions) {
        expect(
          () => renderer.resize(width, height),
        ).toThrow(RangeError);
      }
    });
  });

  describe("clear", () => {
    it("clears the logical canvas area", () => {
      renderer.resize(400, 300);
      context.clearRect.mockClear();

      renderer.clear();

      expect(context.clearRect).toHaveBeenCalledWith(
        0,
        0,
        400,
        300,
      );
    });

    it("uses logical rather than physical dimensions", () => {
      renderer.resize(400, 300);

      renderer.clear();

      expect(context.clearRect).toHaveBeenCalledWith(
        0,
        0,
        renderer.width,
        renderer.height,
      );

      expect(context.clearRect).not.toHaveBeenCalledWith(
        0,
        0,
        canvas.width,
        canvas.height,
      );
    });
  });

  describe("draw", () => {
    beforeEach(() => {
      renderer.resize(400, 300);
      vi.clearAllMocks();
    });

    it("requires a valid snow accumulator", () => {
      expect(() => renderer.draw(null)).toThrow(TypeError);

      expect(() =>
        renderer.draw({}),
      ).toThrow(TypeError);
    });

    it("rejects opacity outside the range 0 to 1", () => {
      const accumulator = createAccumulator();

      for (const opacity of [-0.1, 1.1, NaN, Infinity]) {
        expect(() =>
          renderer.draw(accumulator, { opacity }),
        ).toThrow(RangeError);
      }
    });

    it("rejects an invalid snow color", () => {
      const accumulator = createAccumulator();

      expect(() =>
        renderer.draw(accumulator, { color: "" }),
      ).toThrow(TypeError);

      expect(() =>
        renderer.draw(accumulator, { color: 123 }),
      ).toThrow(TypeError);
    });

    it("clears the canvas before drawing", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator);

      expect(context.clearRect).toHaveBeenCalledWith(
        0,
        0,
        400,
        300,
      );
    });

    it("does not draw an empty profile", () => {
      const accumulator = createAccumulator({
        isEmpty: true,
      });

      renderer.draw(accumulator);

      expect(context.save).not.toHaveBeenCalled();
      expect(context.fill).not.toHaveBeenCalled();
      expect(context.stroke).not.toHaveBeenCalled();
    });

    it("does not draw when the profile is empty", () => {
      const accumulator = createAccumulator({
        profile: [],
        isEmpty: false,
      });

      renderer.draw(accumulator);

      expect(context.save).not.toHaveBeenCalled();
      expect(context.fill).not.toHaveBeenCalled();
    });

    it("does not draw when opacity is zero", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator, {
        opacity: 0,
      });

      expect(context.save).not.toHaveBeenCalled();
      expect(context.fill).not.toHaveBeenCalled();
    });

    it("retrieves the accumulator profile", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator);

      expect(accumulator.getProfile).toHaveBeenCalledTimes(1);
    });

    it("saves and restores the canvas context", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator);

      expect(context.save).toHaveBeenCalledTimes(1);
      expect(context.restore).toHaveBeenCalledTimes(1);

      expect(
        context.save.mock.invocationCallOrder[0],
      ).toBeLessThan(
        context.restore.mock.invocationCallOrder[0],
      );
    });

    it("applies the configured opacity", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator, {
        opacity: 0.5,
      });

      expect(context.globalAlpha).toBe(0.175);
    });

    it("creates the snow body path", () => {
      const accumulator = createAccumulator({
        profile: [2, 4, 6],
        resolution: 10,
      });

      renderer.draw(accumulator);

      expect(context.beginPath).toHaveBeenCalled();
      expect(context.moveTo).toHaveBeenCalledWith(0, 0);
      expect(context.lineTo).toHaveBeenCalledWith(0, 2);
      expect(context.lineTo).toHaveBeenCalledWith(10, 4);
      expect(context.lineTo).toHaveBeenCalledWith(20, 6);
      expect(context.lineTo).toHaveBeenCalledWith(400, 0);
      expect(context.closePath).toHaveBeenCalledTimes(1);
    });

    it("clamps negative profile depths to zero", () => {
      const accumulator = createAccumulator({
        profile: [-5, 3],
        resolution: 10,
      });

      renderer.draw(accumulator);

      expect(context.lineTo).toHaveBeenCalledWith(0, 0);
      expect(context.lineTo).toHaveBeenCalledWith(10, 3);
    });

    it("creates the snow gradient using accumulator maxHeight", () => {
      const accumulator = createAccumulator({
        maxHeight: 24,
      });

      renderer.draw(accumulator);

      expect(context.createLinearGradient).toHaveBeenCalledWith(
        0,
        0,
        0,
        24,
      );
    });

    it("adds the configured gradient colors", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator, {
        color: "#eeeeee",
        shadowColor: "#123456",
        highlightColor: "#ffffff",
      });

      expect(context.gradient.addColorStop).toHaveBeenCalledTimes(3);

      expect(context.gradient.addColorStop).toHaveBeenNthCalledWith(
        1,
        0,
        "#ffffff",
      );

      expect(context.gradient.addColorStop).toHaveBeenNthCalledWith(
        2,
        0.35,
        "#eeeeee",
      );

      expect(context.gradient.addColorStop).toHaveBeenNthCalledWith(
        3,
        1,
        "#123456",
      );
    });

    it("fills the snow body with the generated gradient", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator);

      expect(context.fill).toHaveBeenCalled();
      expect(context.createLinearGradient).toHaveReturnedWith(context.gradient);
    });

    it("draws the soft upper snow edge", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator);

      expect(context.stroke).toHaveBeenCalledTimes(1);
      expect(context.strokeStyle).toBe(
        "rgba(255, 255, 255, 0.85)",
      );
      expect(context.lineWidth).toBe(1.5);
      expect(context.lineCap).toBe("round");
      expect(context.lineJoin).toBe("round");
    });

    it("draws highlights only for sufficiently deep segments", () => {
      const accumulator = createAccumulator({
        profile: [1, 2, 4, 5, 1, 8],
        resolution: 10,
      });

      renderer.draw(accumulator);

      // Highlights are drawn at indices divisible by three
      // when their depth is at least 2.
      expect(context.arc).toHaveBeenCalledTimes(1);
      expect(context.arc).toHaveBeenCalledWith(
        30,
        2.25,
        0.7,
        0,
        Math.PI * 2,
      );
    });

    it("uses the reduced opacity for surface highlights", () => {
      const accumulator = createAccumulator({
        profile: [4, 4, 4],
      });

      renderer.draw(accumulator, {
        opacity: 0.8,
      });

      expect(context.globalAlpha).toBeCloseTo(0.28);
    });

    it("does not draw highlights for shallow segments", () => {
      const accumulator = createAccumulator({
        profile: [1, 1, 1, 1, 1, 1],
      });

      renderer.draw(accumulator);

      expect(context.arc).not.toHaveBeenCalled();
    });

    it("does not draw highlights for non-multiple-of-three indices", () => {
      const accumulator = createAccumulator({
        profile: [0, 5, 5, 0, 5, 5],
      });

      renderer.draw(accumulator);

      expect(context.arc).not.toHaveBeenCalled();
    });

    it("supports custom highlight and shadow colors", () => {
      const accumulator = createAccumulator();

      renderer.draw(accumulator, {
        color: "#ff0000",
        shadowColor: "#0000ff",
        highlightColor: "#00ff00",
      });

      expect(context.gradient.addColorStop).toHaveBeenCalledWith(
        0,
        "#00ff00",
      );

      expect(context.gradient.addColorStop).toHaveBeenCalledWith(
        1,
        "#0000ff",
      );
    });
  });

  describe("destroy", () => {
    it("clears the canvas", () => {
      renderer.resize(400, 300);
      context.clearRect.mockClear();

      renderer.destroy();

      expect(context.clearRect).toHaveBeenCalledWith(
        0,
        0,
        400,
        300,
      );
    });

    it("resets logical dimensions", () => {
      renderer.resize(400, 300);

      renderer.destroy();

      expect(renderer.width).toBe(0);
      expect(renderer.height).toBe(0);
    });

    it("can be destroyed when dimensions are still zero", () => {
      expect(() => renderer.destroy()).not.toThrow();

      expect(renderer.width).toBe(0);
      expect(renderer.height).toBe(0);
    });
  });
});
