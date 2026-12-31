
import { describe, it, expect, vi } from "vitest";

import { Particle } from "../src/core/Particle.js";

import {
  createSummerParticle,
  drawSummerParticle,
  SUMMER_COLORS,
  SUMMER_PARTICLE_TYPES,
} from "../src/seasons/summer.js";

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
  };
}

function createRandom(value = 0.5) {
  return () => value;
}

function createParticle(particleType = "dust", overrides = {}) {
  return {
    x: 100,
    y: 150,
    size: 2,
    opacity: 0.7,
    rotation: 0.5,
    color: "#FFD166",
    particleType,
    ...overrides,
  };
}

describe("Summer constants", () => {
  it("exports the expected particle types", () => {
    expect(SUMMER_PARTICLE_TYPES).toEqual([
      "dust",
      "mote",
      "spark",
      "orb",
      "pollen",
      "glow",
    ]);
  });

  it("exports a non-empty summer color palette", () => {
    expect(SUMMER_COLORS.length).toBeGreaterThan(0);

    for (const color of SUMMER_COLORS) {
      expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});

describe("createSummerParticle", () => {
  it("creates a Particle instance", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
      random: createRandom(),
    });

    expect(particle).toBeInstanceOf(Particle);
  });

  it("places particles within the canvas dimensions", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(particle.x).toBe(400);
    expect(particle.y).toBe(300);
  });

  it("generates horizontal velocity within the expected range", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
    });

    expect(particle.vx).toBeGreaterThanOrEqual(-3);
    expect(particle.vx).toBeLessThanOrEqual(3);
  });

  it("generates upward vertical velocity", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
    });

    expect(particle.vy).toBeGreaterThanOrEqual(-5);
    expect(particle.vy).toBeLessThanOrEqual(-1);
  });

  it.each([
    ["dust", 0.7, 1.6],
    ["mote", 1.2, 2.5],
    ["spark", 1.1, 2.2],
    ["orb", 2.5, 4.5],
    ["pollen", 1, 2],
    ["glow", 2.5, 4],
  ])(
    "creates a %s particle with the correct size range",
    (type, minSize, maxSize) => {
      const particle = createSummerParticle({
        width: 800,
        height: 600,
        random: createRandom(0.5),
        particleTypes: [type],
      });

      expect(particle.particleType).toBe(type);
      expect(particle.size).toBeGreaterThanOrEqual(minSize);
      expect(particle.size).toBeLessThanOrEqual(maxSize);
    },
  );

  it("stores the original size in baseSize", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(particle.baseSize).toBe(particle.size);
  });

  it("assigns a valid summer color", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(SUMMER_COLORS).toContain(particle.color);
  });

  it("generates opacity within the expected range", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
    });

    expect(particle.opacity).toBeGreaterThanOrEqual(0.3);
    expect(particle.opacity).toBeLessThanOrEqual(0.8);
    expect(particle.baseOpacity).toBe(particle.opacity);
  });

  it("initializes floating behaviour properties", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
    });

    expect(particle.drift).toBeGreaterThanOrEqual(0.4);
    expect(particle.drift).toBeLessThanOrEqual(1.4);

    expect(particle.phase).toBeGreaterThanOrEqual(0);
    expect(particle.phase).toBeLessThanOrEqual(Math.PI * 2);

    expect(particle.floatSpeed).toBeGreaterThanOrEqual(0.35);
    expect(particle.floatSpeed).toBeLessThanOrEqual(0.9);
  });

  it("initializes brightness variation properties", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
    });

    expect(particle.opacityPhase).toBeGreaterThanOrEqual(0);
    expect(particle.opacityPhase).toBeLessThanOrEqual(Math.PI * 2);

    expect(particle.opacitySpeed).toBeGreaterThanOrEqual(0.5);
    expect(particle.opacitySpeed).toBeLessThanOrEqual(1.2);
  });

  it("initializes depth variation", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
    });

    expect(particle.depth).toBeGreaterThanOrEqual(0.35);
    expect(particle.depth).toBeLessThanOrEqual(1);
  });

  it("uses the default particle types when none are supplied", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(["dust", "mote", "spark", "orb"]).toContain(
      particle.particleType,
    );
  });

  it("allows all supported particle types", () => {
    for (const type of SUMMER_PARTICLE_TYPES) {
      const particle = createSummerParticle({
        width: 800,
        height: 600,
        random: createRandom(0.5),
        particleTypes: [type],
      });

      expect(particle.particleType).toBe(type);
    }
  });

  it("rejects invalid width", () => {
    for (const width of [0, -1, NaN, Infinity, undefined]) {
      expect(() =>
        createSummerParticle({
          width,
          height: 600,
        }),
      ).toThrow(RangeError);
    }
  });

  it("rejects invalid height", () => {
    for (const height of [0, -1, NaN, Infinity, undefined]) {
      expect(() =>
        createSummerParticle({
          width: 800,
          height,
        }),
      ).toThrow(RangeError);
    }
  });

  it("rejects a non-function random argument", () => {
    expect(() =>
      createSummerParticle({
        width: 800,
        height: 600,
        random: 123,
      }),
    ).toThrow(TypeError);
  });

  it("rejects empty particle types", () => {
    expect(() =>
      createSummerParticle({
        width: 800,
        height: 600,
        particleTypes: [],
      }),
    ).toThrow(TypeError);
  });

  it("rejects non-array particle types", () => {
    expect(() =>
      createSummerParticle({
        width: 800,
        height: 600,
        particleTypes: "dust",
      }),
    ).toThrow(TypeError);
  });

  it("rejects unsupported particle types", () => {
    expect(() =>
      createSummerParticle({
        width: 800,
        height: 600,
        particleTypes: ["dust", "fire"],
      }),
    ).toThrow(TypeError);
  });
});

describe("drawSummerParticle", () => {
  it("draws a dust particle using an arc", () => {
    const context = createContext();

    drawSummerParticle(context, createParticle("dust"));

    expect(context.beginPath).toHaveBeenCalledOnce();
    expect(context.arc).toHaveBeenCalledWith(
      0,
      0,
      2,
      0,
      Math.PI * 2,
    );
    expect(context.fill).toHaveBeenCalledOnce();
  });

  it("draws a mote particle using an ellipse", () => {
    const context = createContext();

    drawSummerParticle(context, createParticle("mote"));

    expect(context.ellipse).toHaveBeenCalledWith(
      0,
      0,
      2,
      1.5,
      0,
      0,
      Math.PI * 2,
    );
    expect(context.fill).toHaveBeenCalledOnce();
  });

  it("draws a spark using an eight-point shape", () => {
    const context = createContext();

    drawSummerParticle(context, createParticle("spark"));

    expect(context.moveTo).toHaveBeenCalledOnce();
    expect(context.lineTo).toHaveBeenCalledTimes(7);
    expect(context.closePath).toHaveBeenCalledOnce();
    expect(context.fill).toHaveBeenCalledOnce();
  });

  it("draws an orb with an illuminated centre", () => {
    const context = createContext();

    drawSummerParticle(context, createParticle("orb"));

    expect(context.arc).toHaveBeenCalledTimes(2);
    expect(context.fill).toHaveBeenCalledTimes(2);
    expect(context.globalAlpha).toBeCloseTo(0.7 * 0.55);
  });

  it("draws pollen using the mote shape", () => {
    const context = createContext();

    drawSummerParticle(context, createParticle("pollen"));

    expect(context.ellipse).toHaveBeenCalledOnce();
    expect(context.arc).not.toHaveBeenCalled();
  });

  it("draws glow using the orb shape", () => {
    const context = createContext();

    drawSummerParticle(context, createParticle("glow"));

    expect(context.arc).toHaveBeenCalledTimes(2);
    expect(context.fill).toHaveBeenCalledTimes(2);
  });

  it("defaults to dust when particleType is missing", () => {
    const context = createContext();

    drawSummerParticle(
      context,
      createParticle(undefined),
    );

    expect(context.arc).toHaveBeenCalledOnce();
  });

  it("applies particle position and rotation", () => {
    const context = createContext();

    drawSummerParticle(
      context,
      createParticle("dust", {
        x: 45,
        y: 90,
        rotation: 1.25,
      }),
    );

    expect(context.translate).toHaveBeenCalledWith(45, 90);
    expect(context.rotate).toHaveBeenCalledWith(1.25);
  });

  it("applies particle opacity and color", () => {
    const context = createContext();

    drawSummerParticle(
      context,
      createParticle("dust", {
        opacity: 0.45,
        color: "#F5A623",
      }),
    );

    expect(context.globalAlpha).toBe(0.45);
    expect(context.fillStyle).toBe("#F5A623");
    expect(context.shadowColor).toBe("#F5A623");
  });

  it.each([
    ["dust", 2],
    ["pollen", 2],
    ["mote", 3],
    ["spark", 5],
    ["orb", 4],
    ["glow", 4],
  ])(
    "applies the correct shadow blur to %s",
    (type, multiplier) => {
      const context = createContext();
      const size = 3;

      drawSummerParticle(
        context,
        createParticle(type, { size }),
      );

      expect(context.shadowBlur).toBe(size * multiplier);
    },
  );

  it("saves and restores the canvas context", () => {
    const context = createContext();

    drawSummerParticle(context, createParticle("dust"));

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("restores context when drawing fails", () => {
    const context = createContext();

    context.arc.mockImplementation(() => {
      throw new Error("Canvas drawing failed");
    });

    expect(() =>
      drawSummerParticle(context, createParticle("dust")),
    ).toThrow("Canvas drawing failed");

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("throws for unsupported particle types", () => {
    const context = createContext();

    expect(() =>
      drawSummerParticle(
        context,
        createParticle("fire"),
      ),
    ).toThrow(RangeError);

    expect(context.save).not.toHaveBeenCalled();
  });
});
