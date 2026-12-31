
import { describe, it, expect, vi, beforeEach } from "vitest";
import { CanvasRenderer } from "../src/core/CanvasRenderer.js";

describe("CanvasRenderer", () => {
  let canvas;
  let context;
  let renderer;

  beforeEach(() => {
    context = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
    };

    canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
    };

    renderer = new CanvasRenderer(canvas, { pixelRatio: 1 });
  });

  // Constructor
  describe("constructor", () => {
    it("should create an instance", () => {
      expect(renderer).toBeInstanceOf(CanvasRenderer);
    });

    it("should store the canvas element", () => {
      expect(renderer.canvas).toBe(canvas);
    });

    it("should obtain the 2D canvas context", () => {
      expect(canvas.getContext).toHaveBeenCalledWith("2d");
      expect(renderer.context).toBe(context);
    });

    it("should initialize dimensions to zero", () => {
      expect(renderer.width).toBe(0);
      expect(renderer.height).toBe(0);
    });

    it("should reject a missing canvas", () => {
      expect(() => new CanvasRenderer()).toThrow(TypeError);
    });

    it("should reject null canvas", () => {
      expect(() => new CanvasRenderer(null)).toThrow(TypeError);
    });

    it("should reject an object without getContext", () => {
      expect(() => new CanvasRenderer({})).toThrow(TypeError);
    });

    it("should reject a non-function getContext", () => {
      expect(() => new CanvasRenderer({ getContext: true })).toThrow(TypeError);
    });

    it("should reject a canvas without a 2D context", () => {
      const invalidCanvas = {
        getContext: vi.fn(() => null),
      };

      expect(() => new CanvasRenderer(invalidCanvas)).toThrow(
        "Unable to create 2D canvas context"
      );
    });

    it("should use the provided pixel ratio", () => {
      const customRenderer = new CanvasRenderer(canvas, {
        pixelRatio: 2,
      });

      expect(customRenderer.pixelRatio).toBe(2);
    });

    it("should default pixel ratio to devicePixelRatio", () => {
      vi.stubGlobal("devicePixelRatio", 2.5);

      const customRenderer = new CanvasRenderer(canvas);

      expect(customRenderer.pixelRatio).toBe(2.5);
    });

    it("should default pixel ratio to 1 when devicePixelRatio is unavailable", () => {
      vi.stubGlobal("devicePixelRatio", undefined);

      const customRenderer = new CanvasRenderer(canvas);

      expect(customRenderer.pixelRatio).toBe(1);
    });

    it.each([0, -1, NaN, Infinity, -Infinity, "2", null])(
      "should reject invalid pixel ratio: %s",
      (pixelRatio) => {
        expect(
          () => new CanvasRenderer(canvas, { pixelRatio })
        ).toThrow(RangeError);
      }
    );
  });

  // Resize
  describe("resize", () => {
    it("should update logical dimensions", () => {
      renderer.resize(400, 300);

      expect(renderer.width).toBe(400);
      expect(renderer.height).toBe(300);
    });

    it("should update physical canvas dimensions", () => {
      renderer.resize(400, 300);

      expect(canvas.width).toBe(400);
      expect(canvas.height).toBe(300);
    });

    it("should scale physical dimensions using pixel ratio", () => {
      const scaledRenderer = new CanvasRenderer(canvas, {
        pixelRatio: 2,
      });

      scaledRenderer.resize(400, 300);

      expect(canvas.width).toBe(800);
      expect(canvas.height).toBe(600);
    });

    it("should round physical dimensions", () => {
      const scaledRenderer = new CanvasRenderer(canvas, {
        pixelRatio: 1.5,
      });

      scaledRenderer.resize(101, 99);

      expect(canvas.width).toBe(152);
      expect(canvas.height).toBe(149);
    });

    it("should apply the pixel ratio transform", () => {
      const scaledRenderer = new CanvasRenderer(canvas, {
        pixelRatio: 2,
      });

      scaledRenderer.resize(400, 300);

      expect(context.setTransform).toHaveBeenCalledWith(
        2, 0, 0, 2, 0, 0
      );
    });

    it("should allow zero dimensions", () => {
      renderer.resize(0, 0);

      expect(renderer.width).toBe(0);
      expect(renderer.height).toBe(0);
      expect(canvas.width).toBe(0);
      expect(canvas.height).toBe(0);
    });

    it.each([
      [-1, 100],
      [100, -1],
      [NaN, 100],
      [100, NaN],
      [Infinity, 100],
      [100, Infinity],
      [-Infinity, 100],
      [100, -Infinity],
      ["100", 100],
      [100, "100"],
      [null, 100],
      [100, null],
    ])("should reject invalid dimensions: %s x %s", (width, height) => {
      expect(() => renderer.resize(width, height)).toThrow(RangeError);
    });

    it("should preserve previous dimensions after invalid resize", () => {
      renderer.resize(400, 300);

      expect(() => renderer.resize(-1, 200)).toThrow(RangeError);

      expect(renderer.width).toBe(400);
      expect(renderer.height).toBe(300);
    });
  });

  // Clear
  describe("clear", () => {
    it("should clear the canvas using logical dimensions", () => {
      renderer.resize(400, 300);
      renderer.clear();

      expect(context.clearRect).toHaveBeenCalledWith(0, 0, 400, 300);
    });

    it("should clear the canvas with zero dimensions initially", () => {
      renderer.clear();

      expect(context.clearRect).toHaveBeenCalledWith(0, 0, 0, 0);
    });
  });

  // Render
  describe("render", () => {
    it("should accept an empty particle array", () => {
      expect(() => renderer.render([], vi.fn())).not.toThrow();
    });

    it("should clear the canvas before drawing", () => {
      const drawParticle = vi.fn();

      renderer.resize(400, 300);
      renderer.render([], drawParticle);

      expect(context.clearRect).toHaveBeenCalledWith(0, 0, 400, 300);
    });

    it("should draw every particle", () => {
      const particles = [
        { id: 1 },
        { id: 2 },
        { id: 3 },
      ];

      const drawParticle = vi.fn();

      renderer.render(particles, drawParticle);

      expect(drawParticle).toHaveBeenCalledTimes(3);
    });

    it("should pass context and particle to drawParticle", () => {
      const particle = { x: 10, y: 20 };
      const drawParticle = vi.fn();

      renderer.render([particle], drawParticle);

      expect(drawParticle).toHaveBeenCalledWith(context, particle);
    });

    it("should preserve particle drawing order", () => {
      const particles = [{ id: 1 }, { id: 2 }, { id: 3 }];
      const drawOrder = [];

      renderer.render(particles, (_, particle) => {
        drawOrder.push(particle.id);
      });

      expect(drawOrder).toEqual([1, 2, 3]);
    });

    it("should save and restore context for each particle", () => {
      const particles = [{}, {}, {}];

      renderer.render(particles, vi.fn());

      expect(context.save).toHaveBeenCalledTimes(3);
      expect(context.restore).toHaveBeenCalledTimes(3);
    });

    it("should isolate drawing state between particles", () => {
      const firstParticle = {};
      const secondParticle = {};

      const drawParticle = vi.fn();

      renderer.render([firstParticle, secondParticle], drawParticle);

      expect(context.save).toHaveBeenCalledTimes(2);
      expect(context.restore).toHaveBeenCalledTimes(2);
    });

    it("should restore context when drawing throws", () => {
      const error = new Error("Drawing failed");

      expect(() => {
        renderer.render([{}], () => {
          throw error;
        });
      }).toThrow(error);

      expect(context.save).toHaveBeenCalledTimes(1);
      expect(context.restore).toHaveBeenCalledTimes(1);
    });

    it("should restore context for every particle when one particle throws", () => {
      const drawParticle = vi.fn()
        .mockImplementationOnce(() => {})
        .mockImplementationOnce(() => {
          throw new Error("Drawing failed");
        });

      expect(() => {
        renderer.render([{}, {}, {}], drawParticle);
      }).toThrow("Drawing failed");

      expect(context.save).toHaveBeenCalledTimes(2);
      expect(context.restore).toHaveBeenCalledTimes(2);
    });

    it("should reject non-array particles", () => {
      expect(() => renderer.render(null, vi.fn())).toThrow(TypeError);
      expect(() => renderer.render({}, vi.fn())).toThrow(TypeError);
      expect(() => renderer.render("particles", vi.fn())).toThrow(TypeError);
    });

    it("should reject a missing drawParticle callback", () => {
      expect(() => renderer.render([])).toThrow(TypeError);
    });

    it("should reject a non-function drawParticle callback", () => {
      expect(() => renderer.render([], "invalid")).toThrow(TypeError);
    });
  });
});
