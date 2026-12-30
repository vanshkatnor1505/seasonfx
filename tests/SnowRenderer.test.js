
import { describe, it, expect, vi, beforeEach } from "vitest";
import { SnowRenderer } from "../src/seasons/SnowRenderer.js";
import { SnowAccumulator } from "../src/seasons/SnowAccumulator.js";

function createMockCanvas() {
  const context = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    createLinearGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),
  };

  return {
    canvas: {
      width: 0,
      height: 0,
      style: {},
      getContext: vi.fn(() => context),
    },
    context,
  };
}

describe("SnowRenderer", () => {
  let canvas;
  let context;
  let renderer;
  let accumulator;

  beforeEach(() => {
    const mock = createMockCanvas();

    canvas = mock.canvas;
    context = mock.context;

    renderer = new SnowRenderer(canvas, { pixelRatio: 2 });

    accumulator = new SnowAccumulator({
      width: 100,
      maxHeight: 20,
      resolution: 5,
    });
  });

  it("requires a valid canvas", () => {
    expect(() => new SnowRenderer()).toThrow();
    expect(() => new SnowRenderer({})).toThrow();
  });

  it("requires a 2D context", () => {
    expect(() => new SnowRenderer({
      getContext: () => null,
    })).toThrow();
  });

  it("validates pixel ratio", () => {
    expect(() => new SnowRenderer(canvas, {
      pixelRatio: 0,
    })).toThrow();
  });

  it("resizes canvas using pixel ratio", () => {
    renderer.resize(100, 50);

    expect(canvas.width).toBe(200);
    expect(canvas.height).toBe(100);

    expect(context.setTransform).toHaveBeenCalledWith(
      2, 0, 0, 2, 0, 0,
    );
  });

  it("rejects invalid canvas dimensions", () => {
    expect(() => renderer.resize(0, 50)).toThrow();
    expect(() => renderer.resize(100, -1)).toThrow();
  });

  it("clears the canvas", () => {
    renderer.resize(100, 50);
    renderer.clear();

    expect(context.clearRect).toHaveBeenCalledWith(
      0, 0, 100, 50,
    );
  });

  it("rejects invalid accumulators", () => {
    expect(() => renderer.draw(null)).toThrow();
  });

  it("validates draw options", () => {
    expect(() => renderer.draw(accumulator, {
      opacity: 2,
    })).toThrow();

    expect(() => renderer.draw(accumulator, {
      color: "",
    })).toThrow();
  });

  it("does not draw an empty profile", () => {
    renderer.resize(100, 30);
    renderer.draw(accumulator);

    expect(context.fill).not.toHaveBeenCalled();
  });

  it("draws accumulated snow", () => {
    renderer.resize(100, 30);
    accumulator.addSnow(50, 10);

    renderer.draw(accumulator);

    expect(context.beginPath).toHaveBeenCalled();
    expect(context.fill).toHaveBeenCalled();
    expect(context.stroke).toHaveBeenCalled();
    expect(context.restore).toHaveBeenCalled();
  });

  it("does not draw when opacity is zero", () => {
    renderer.resize(100, 30);
    accumulator.addSnow(50, 10);

    renderer.draw(accumulator, { opacity: 0 });

    expect(context.fill).not.toHaveBeenCalled();
  });

  it("creates a gradient for snow shading", () => {
    renderer.resize(100, 30);
    accumulator.addSnow(50, 10);

    renderer.draw(accumulator);

    expect(context.createLinearGradient).toHaveBeenCalled();
  });

  it("destroys renderer state", () => {
    renderer.resize(100, 30);
    renderer.destroy();

    expect(renderer.width).toBe(0);
    expect(renderer.height).toBe(0);
    expect(context.clearRect).toHaveBeenCalled();
  });
});
