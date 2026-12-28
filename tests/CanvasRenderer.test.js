
import { describe, it, expect, vi } from "vitest";
import { CanvasRenderer } from "../src/core/CanvasRenderer.js";

function createMockCanvas() {
  const context = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn()
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => context)
  };

  return { canvas, context };
}

describe("CanvasRenderer", () => {
  it("should require a valid canvas", () => {
    expect(() => new CanvasRenderer()).toThrow(TypeError);
  });

  it("should initialize with a 2D context", () => {
    const { canvas } = createMockCanvas();

    const renderer = new CanvasRenderer(canvas);

    expect(renderer.canvas).toBe(canvas);
    expect(renderer.width).toBe(0);
    expect(renderer.height).toBe(0);
  });

  it("should reject an unavailable 2D context", () => {
    const canvas = {
      getContext: () => null
    };

    expect(() => new CanvasRenderer(canvas)).toThrow();
  });

  it("should resize the canvas according to pixel ratio", () => {
    const { canvas, context } = createMockCanvas();

    const renderer = new CanvasRenderer(canvas, {
      pixelRatio: 2
    });

    renderer.resize(400, 300);

    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(600);

    expect(context.setTransform).toHaveBeenCalledWith(
      2, 0, 0, 2, 0, 0
    );
  });

  it("should reject invalid dimensions", () => {
    const { canvas } = createMockCanvas();
    const renderer = new CanvasRenderer(canvas);

    expect(() => renderer.resize(-100, 200)).toThrow(RangeError);
    expect(() => renderer.resize(100, NaN)).toThrow(RangeError);
  });

  it("should clear the canvas", () => {
    const { canvas, context } = createMockCanvas();
    const renderer = new CanvasRenderer(canvas);

    renderer.resize(400, 300);
    renderer.clear();

    expect(context.clearRect).toHaveBeenCalledWith(0, 0, 400, 300);
  });

  it("should draw every particle", () => {
    const { canvas, context } = createMockCanvas();
    const renderer = new CanvasRenderer(canvas);

    const particles = [{ x: 10 }, { x: 20 }];
    const drawParticle = vi.fn();

    renderer.render(particles, drawParticle);

    expect(drawParticle).toHaveBeenCalledTimes(2);
    expect(drawParticle).toHaveBeenNthCalledWith(
      1, context, particles[0]
    );
    expect(drawParticle).toHaveBeenNthCalledWith(
      2, context, particles[1]
    );
  });

  it("should save and restore context for each particle", () => {
    const { canvas, context } = createMockCanvas();
    const renderer = new CanvasRenderer(canvas);

    renderer.render([{}, {}, {}], vi.fn());

    expect(context.save).toHaveBeenCalledTimes(3);
    expect(context.restore).toHaveBeenCalledTimes(3);
  });

  it("should restore context even if drawing throws", () => {
    const { canvas, context } = createMockCanvas();
    const renderer = new CanvasRenderer(canvas);

    expect(() =>
      renderer.render([{}], () => {
        throw new Error("Drawing failed");
      })
    ).toThrow("Drawing failed");

    expect(context.restore).toHaveBeenCalledTimes(1);
  });
});
