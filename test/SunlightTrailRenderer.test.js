
import { describe, it, expect, vi, beforeEach } from "vitest";
import { SunlightTrailRenderer } from "../src/seasons/SunlightTrailRenderer.js";

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    globalAlpha: 1,
    fillStyle: "",
    shadowColor: "",
    shadowBlur: 0,
  };
}

function createParticle(overrides = {}) {
  return {
    x: 100,
    y: 150,
    size: 2,
    opacity: 0.8,
    colorIndex: 0,
    ...overrides,
  };
}

function createTrail(particles = []) {
  return { particles };
}

describe("SunlightTrailRenderer constructor", () => {
  it("creates a renderer instance", () => {
    const renderer = new SunlightTrailRenderer();

    expect(renderer).toBeInstanceOf(SunlightTrailRenderer);
  });

  it("uses default colors", () => {
    const renderer = new SunlightTrailRenderer();

    expect(renderer.colors).toEqual([
      "#FFF4C2",
      "#FFE49A",
      "#FFD166",
      "#FFC04D",
      "#F5A623",
    ]);
  });

  it("uses the default glow strength", () => {
    const renderer = new SunlightTrailRenderer();

    expect(renderer.glowStrength).toBe(0.3);
  });

  it("accepts custom colors and glow strength", () => {
    const colors = ["#FF0000", "#00FF00"];

    const renderer = new SunlightTrailRenderer({
      colors,
      glowStrength: 1.5,
    });

    expect(renderer.colors).toEqual(colors);
    expect(renderer.glowStrength).toBe(1.5);
  });

  it("copies the supplied colors array", () => {
    const colors = ["#FF0000"];
    const renderer = new SunlightTrailRenderer({ colors });

    colors.push("#00FF00");

    expect(renderer.colors).toEqual(["#FF0000"]);
  });

  it.each([
    undefined,
    null,
    "red",
    [],
    [""],
    ["#FFFFFF", null],
    ["#FFFFFF", 123],
  ])("rejects invalid colors: %s", (colors) => {
    expect(
      () => new SunlightTrailRenderer({ colors }),
    ).toThrow(TypeError);
  });

  it.each([-1, 3.1, NaN, Infinity, -Infinity])(
    "rejects invalid glow strength: %s",
    (glowStrength) => {
      expect(
        () => new SunlightTrailRenderer({ glowStrength }),
      ).toThrow(RangeError);
    },
  );

  it("accepts glow strength zero", () => {
    const renderer = new SunlightTrailRenderer({
      glowStrength: 0,
    });

    expect(renderer.glowStrength).toBe(0);
  });

  it("accepts glow strength three", () => {
    const renderer = new SunlightTrailRenderer({
      glowStrength: 3,
    });

    expect(renderer.glowStrength).toBe(3);
  });
});

describe("SunlightTrailRenderer.drawParticle", () => {
  let renderer;
  let context;

  beforeEach(() => {
    renderer = new SunlightTrailRenderer();
    context = createContext();
  });

  it("draws the outer glow and bright particle core", () => {
    const particle = createParticle();

    renderer.drawParticle(context, particle);

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();

    expect(context.translate).toHaveBeenCalledWith(100, 150);
    expect(context.beginPath).toHaveBeenCalledTimes(2);
    expect(context.arc).toHaveBeenCalledTimes(2);
    expect(context.fill).toHaveBeenCalledTimes(2);
  });

  it("uses the particle's indexed color", () => {
    const particle = createParticle({
      colorIndex: 2,
    });

    renderer.drawParticle(context, particle);

    expect(context.fillStyle).toBe("#FFD166");
    expect(context.shadowColor).toBe("#FFD166");
  });

  it("wraps color indexes using the palette length", () => {
    const particle = createParticle({
      colorIndex: 6,
    });

    renderer.drawParticle(context, particle);

    // 6 % 5 = 1
    expect(context.fillStyle).toBe("#FFE49A");
  });

  it("uses the expected outer glow radius", () => {
    const particle = createParticle({
      size: 4,
    });

    renderer.drawParticle(context, particle);

    expect(context.arc).toHaveBeenNthCalledWith(
      1,
      0,
      0,
      7.2,
      0,
      Math.PI * 2,
    );
  });

  it("uses the expected bright core radius", () => {
    const particle = createParticle({
      size: 4,
    });

    renderer.drawParticle(context, particle);

    expect(context.arc).toHaveBeenNthCalledWith(
      2,
      0,
      0,
      2.2,
      0,
      Math.PI * 2,
    );
  });

  it("applies the configured glow strength", () => {
    renderer.setGlowStrength(2);

    const particle = createParticle({
      size: 3,
    });

    renderer.drawParticle(context, particle);

    // The final shadowBlur is the bright core blur.
    expect(context.shadowBlur).toBeCloseTo(12);
  });

  it("uses separate alpha levels for glow and core", () => {
    const particle = createParticle({
      opacity: 0.8,
    });

    renderer.drawParticle(context, particle);

    // The final globalAlpha is the core alpha.
    expect(context.globalAlpha).toBeCloseTo(0.8 * 0.75);
  });

  it("does not draw particles with zero opacity", () => {
    renderer.drawParticle(
      context,
      createParticle({ opacity: 0 }),
    );

    expect(context.save).not.toHaveBeenCalled();
    expect(context.arc).not.toHaveBeenCalled();
    expect(context.fill).not.toHaveBeenCalled();
  });

  it("does not draw particles with negative opacity", () => {
    renderer.drawParticle(
      context,
      createParticle({ opacity: -0.5 }),
    );

    expect(context.save).not.toHaveBeenCalled();
    expect(context.fill).not.toHaveBeenCalled();
  });

  it("restores the context after drawing", () => {
    renderer.drawParticle(context, createParticle());

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("restores the context when drawing throws", () => {
    context.arc.mockImplementationOnce(() => {
      throw new Error("Canvas drawing failed");
    });

    expect(() =>
      renderer.drawParticle(context, createParticle()),
    ).toThrow("Canvas drawing failed");

    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("uses custom colors after palette replacement", () => {
    renderer.setColors(["#123456"]);

    renderer.drawParticle(
      context,
      createParticle({ colorIndex: 0 }),
    );

    expect(context.fillStyle).toBe("#123456");
    expect(context.shadowColor).toBe("#123456");
  });
});

describe("SunlightTrailRenderer.render", () => {
  let renderer;
  let context;

  beforeEach(() => {
    renderer = new SunlightTrailRenderer();
    context = createContext();
  });

  it("renders every particle in the trail", () => {
    const trail = createTrail([
      createParticle({ x: 10 }),
      createParticle({ x: 20 }),
      createParticle({ x: 30 }),
    ]);

    renderer.render(context, trail);

    expect(context.save).toHaveBeenCalledTimes(3);
    expect(context.restore).toHaveBeenCalledTimes(3);
    expect(context.arc).toHaveBeenCalledTimes(6);
  });

  it("does not draw anything for an empty trail", () => {
    renderer.render(context, createTrail());

    expect(context.save).not.toHaveBeenCalled();
    expect(context.arc).not.toHaveBeenCalled();
  });

  it("skips transparent particles", () => {
    const trail = createTrail([
      createParticle({ opacity: 0 }),
      createParticle({ opacity: 0.8 }),
    ]);

    renderer.render(context, trail);

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.arc).toHaveBeenCalledTimes(2);
  });

  it("rejects a missing canvas context", () => {
    expect(() =>
      renderer.render(null, createTrail()),
    ).toThrow(TypeError);
  });

  it("rejects a context without save", () => {
    expect(() =>
      renderer.render({}, createTrail()),
    ).toThrow(TypeError);
  });

  it("rejects a missing trail", () => {
    expect(() =>
      renderer.render(context, null),
    ).toThrow(TypeError);
  });

  it("rejects a trail without a particles array", () => {
    expect(() =>
      renderer.render(context, {}),
    ).toThrow(TypeError);
  });

  it("accepts an empty particles array", () => {
    expect(() =>
      renderer.render(context, { particles: [] }),
    ).not.toThrow();
  });
});

describe("SunlightTrailRenderer.setColors", () => {
  let renderer;

  beforeEach(() => {
    renderer = new SunlightTrailRenderer();
  });

  it("replaces the color palette", () => {
    const colors = ["#112233", "#445566"];

    renderer.setColors(colors);

    expect(renderer.colors).toEqual(colors);
  });

  it("copies the replacement palette", () => {
    const colors = ["#112233"];

    renderer.setColors(colors);
    colors.push("#445566");

    expect(renderer.colors).toEqual(["#112233"]);
  });

  it("rejects an empty palette", () => {
    expect(() => renderer.setColors([])).toThrow(TypeError);
  });

  it("rejects non-array colors", () => {
    expect(() => renderer.setColors("red")).toThrow(TypeError);
  });

  it("rejects invalid color entries", () => {
    expect(() =>
      renderer.setColors(["#FFFFFF", ""]),
    ).toThrow(TypeError);

    expect(() =>
      renderer.setColors(["#FFFFFF", null]),
    ).toThrow(TypeError);
  });

  it("keeps the existing palette when validation fails", () => {
    const originalColors = [...renderer.colors];

    expect(() => renderer.setColors([])).toThrow(TypeError);

    expect(renderer.colors).toEqual(originalColors);
  });
});

describe("SunlightTrailRenderer.setGlowStrength", () => {
  let renderer;

  beforeEach(() => {
    renderer = new SunlightTrailRenderer();
  });

  it("updates glow strength", () => {
    renderer.setGlowStrength(1.8);

    expect(renderer.glowStrength).toBe(1.8);
  });

  it("accepts zero", () => {
    renderer.setGlowStrength(0);

    expect(renderer.glowStrength).toBe(0);
  });

  it("accepts the maximum value", () => {
    renderer.setGlowStrength(3);

    expect(renderer.glowStrength).toBe(3);
  });

  it.each([-1, 3.1, NaN, Infinity, -Infinity])(
    "rejects invalid glow strength: %s",
    (value) => {
      expect(() =>
        renderer.setGlowStrength(value),
      ).toThrow(RangeError);
    },
  );

  it("preserves the previous value after invalid input", () => {
    const original = renderer.glowStrength;

    expect(() => renderer.setGlowStrength(4)).toThrow(
      RangeError,
    );

    expect(renderer.glowStrength).toBe(original);
  });
});

describe("SunlightTrailRenderer.destroy", () => {
  it("clears the color palette", () => {
    const renderer = new SunlightTrailRenderer();

    renderer.destroy();

    expect(renderer.colors).toEqual([]);
  });

  it("can be called more than once", () => {
    const renderer = new SunlightTrailRenderer();

    expect(() => {
      renderer.destroy();
      renderer.destroy();
    }).not.toThrow();

    expect(renderer.colors).toEqual([]);
  });
});
