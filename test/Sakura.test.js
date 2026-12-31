
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import {
  createSakuraParticle,
  drawSakuraParticle,
  SAKURA_COLORS,
  SAKURA_PARTICLE_TYPES,
} from "../src/seasons/sakura.js";

import { Particle } from "../src/core/Particle.js";

function createRandom(value = 0.5) {
  return vi.fn(() => value);
}

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),

    translate: vi.fn(),
    rotate: vi.fn(),

    beginPath: vi.fn(),
    closePath: vi.fn(),

    moveTo: vi.fn(),
    lineTo: vi.fn(),

    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),

    ellipse: vi.fn(),
    arc: vi.fn(),

    fill: vi.fn(),
    stroke: vi.fn(),

    createRadialGradient: vi.fn(() => ({
      addColorStop: vi.fn(),
    })),

    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "",
    globalAlpha: 1,
  };
}

describe("Sakura particle constants", () => {
  it("exports all supported particle types", () => {
    expect(SAKURA_PARTICLE_TYPES).toEqual([
      "petal",
      "cluster",
      "fragment",
      "glow",
    ]);
  });

  it("exports a non-empty color palette", () => {
    expect(SAKURA_COLORS.length).toBeGreaterThan(0);

    for (const color of SAKURA_COLORS) {
      expect(color).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});

describe("createSakuraParticle validation", () => {
  it("rejects missing dimensions", () => {
    expect(() => createSakuraParticle()).toThrow(RangeError);
  });

  it("rejects invalid width", () => {
    for (const width of [0, -1, NaN, Infinity]) {
      expect(() =>
        createSakuraParticle({
          width,
          height: 500,
        }),
      ).toThrow(RangeError);
    }
  });

  it("rejects invalid height", () => {
    for (const height of [0, -1, NaN, Infinity]) {
      expect(() =>
        createSakuraParticle({
          width: 500,
          height,
        }),
      ).toThrow(RangeError);
    }
  });

  it("rejects a non-function random source", () => {
    expect(() =>
      createSakuraParticle({
        width: 500,
        height: 500,
        random: 10,
      }),
    ).toThrow(TypeError);
  });

  it("rejects an empty particle type list", () => {
    expect(() =>
      createSakuraParticle({
        width: 500,
        height: 500,
        particleTypes: [],
      }),
    ).toThrow(TypeError);
  });

  it("rejects invalid particle types", () => {
    expect(() =>
      createSakuraParticle({
        width: 500,
        height: 500,
        particleTypes: ["petal", "invalid"],
      }),
    ).toThrow(TypeError);
  });

  it("rejects a non-array particle type list", () => {
    expect(() =>
      createSakuraParticle({
        width: 500,
        height: 500,
        particleTypes: "petal",
      }),
    ).toThrow(TypeError);
  });
});

describe("createSakuraParticle creation", () => {
  it("creates a Particle instance", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(particle).toBeInstanceOf(Particle);
  });

  it("creates a particle inside the canvas dimensions", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(particle.x).toBe(400);
    expect(particle.y).toBe(300);
  });

  it("creates a petal when petal is the only allowed type", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
      particleTypes: ["petal"],
    });

    expect(particle.type).toBe("petal");
  });

  it("creates a cluster when cluster is the only allowed type", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
      particleTypes: ["cluster"],
    });

    expect(particle.type).toBe("cluster");
  });

  it("creates a fragment when fragment is the only allowed type", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
      particleTypes: ["fragment"],
    });

    expect(particle.type).toBe("fragment");
  });

  it("creates a glow when glow is the only allowed type", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
      particleTypes: ["glow"],
    });

    expect(particle.type).toBe("glow");
  });

  it("keeps generated size within the selected type range", () => {
    const ranges = {
      petal: [3.5, 7],
      cluster: [5, 8],
      fragment: [1.5, 3],
      glow: [1, 2.2],
    };

    for (const type of SAKURA_PARTICLE_TYPES) {
      const particle = createSakuraParticle({
        width: 800,
        height: 600,
        particleTypes: [type],
      });

      const [min, max] = ranges[type];

      expect(particle.size).toBeGreaterThanOrEqual(min);
      expect(particle.size).toBeLessThanOrEqual(max);
    }
  });

  it("generates velocity within the configured ranges", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(particle.vx).toBeGreaterThanOrEqual(-18);
    expect(particle.vx).toBeLessThanOrEqual(18);

    expect(particle.vy).toBeGreaterThanOrEqual(15);
    expect(particle.vy).toBeLessThanOrEqual(45);
  });

  it("generates opacity within the configured range", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(particle.opacity).toBeGreaterThanOrEqual(0.4);
    expect(particle.opacity).toBeLessThanOrEqual(0.9);
  });

  it("generates rotation speed within the configured range", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(particle.rotationSpeed).toBeGreaterThanOrEqual(-1.5);
    expect(particle.rotationSpeed).toBeLessThanOrEqual(1.5);
  });

  it("assigns a color from the Sakura palette", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(SAKURA_COLORS).toContain(particle.color);
  });

  it("stores base velocity and size values", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(particle.baseVx).toBe(particle.vx);
    expect(particle.baseVy).toBe(particle.vy);
    expect(particle.baseSize).toBe(particle.size);
  });

  it("generates depth within the configured range", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(particle.depth).toBeGreaterThanOrEqual(0.45);
    expect(particle.depth).toBeLessThanOrEqual(1.2);
  });

  it("initializes sway and flutter properties", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(particle.swayPhase).toBeTypeOf("number");
    expect(particle.swaySpeed).toBeGreaterThanOrEqual(0.7);
    expect(particle.swaySpeed).toBeLessThanOrEqual(1.8);
    expect(particle.swayAmount).toBeGreaterThanOrEqual(3);
    expect(particle.swayAmount).toBeLessThanOrEqual(12);

    expect(particle.flutterPhase).toBeTypeOf("number");
    expect(particle.flutterSpeed).toBeGreaterThanOrEqual(1);
    expect(particle.flutterSpeed).toBeLessThanOrEqual(3);
  });

  it("initializes individual petal variation", () => {
    const particle = createSakuraParticle({
      width: 800,
      height: 600,
    });

    expect(particle.widthScale).toBeGreaterThanOrEqual(0.8);
    expect(particle.widthScale).toBeLessThanOrEqual(1.15);

    expect(particle.flutterAmount).toBeGreaterThanOrEqual(0.7);
    expect(particle.flutterAmount).toBeLessThanOrEqual(1.3);
  });
});

describe("drawSakuraParticle", () => {
  let context;

  beforeEach(() => {
    context = createContext();
  });

  it("draws a petal particle", () => {
    drawSakuraParticle(context, {
      x: 100,
      y: 150,
      size: 5,
      opacity: 0.8,
      rotation: 0.5,
      color: "#F9A8D4",
      type: "petal",
    });

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.translate).toHaveBeenCalledWith(100, 150);
    expect(context.rotate).toHaveBeenCalledWith(0.5);
    expect(context.bezierCurveTo).toHaveBeenCalled();
    expect(context.fill).toHaveBeenCalled();
    expect(context.stroke).toHaveBeenCalled();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("draws a cluster particle", () => {
    drawSakuraParticle(context, {
      x: 100,
      y: 150,
      size: 6,
      opacity: 0.8,
      rotation: 0,
      color: "#F9A8D4",
      type: "cluster",
    });

    expect(context.bezierCurveTo).toHaveBeenCalledTimes(15);
    expect(context.save).toHaveBeenCalledTimes(6);
    expect(context.restore).toHaveBeenCalledTimes(6);
  });

  it("draws a fragment particle", () => {
    drawSakuraParticle(context, {
      x: 100,
      y: 150,
      size: 2,
      opacity: 0.6,
      rotation: 0,
      color: "#FBCFE8",
      type: "fragment",
    });

    expect(context.ellipse).toHaveBeenCalledOnce();
    expect(context.fill).toHaveBeenCalledOnce();
  });

  it("draws a glow using a radial gradient", () => {
    drawSakuraParticle(context, {
      x: 100,
      y: 150,
      size: 2,
      opacity: 0.5,
      rotation: 0,
      color: "#FFFFFF",
      type: "glow",
    });

    expect(context.createRadialGradient).toHaveBeenCalledOnce();
    expect(context.arc).toHaveBeenCalledOnce();
    expect(context.fill).toHaveBeenCalledOnce();
  });

  it("uses petal rendering for an unknown particle type", () => {
    drawSakuraParticle(context, {
      x: 100,
      y: 150,
      size: 5,
      opacity: 0.8,
      rotation: 0,
      color: "#F9A8D4",
      type: "unknown",
    });

    expect(context.bezierCurveTo).toHaveBeenCalled();
    expect(context.fill).toHaveBeenCalled();
  });

  it("defaults to petal rendering when type is omitted", () => {
    drawSakuraParticle(context, {
      x: 100,
      y: 150,
      size: 5,
      opacity: 0.8,
      rotation: 0,
      color: "#F9A8D4",
    });

    expect(context.bezierCurveTo).toHaveBeenCalled();
  });

  it("applies particle opacity and color", () => {
    drawSakuraParticle(context, {
      x: 100,
      y: 150,
      size: 5,
      opacity: 0.65,
      rotation: 0,
      color: "#F472B6",
      type: "fragment",
    });

    expect(context.globalAlpha).toBe(0.65);
    expect(context.fillStyle).toBe("#F472B6");
  });

  it("restores the canvas state after drawing", () => {
    drawSakuraParticle(context, {
      x: 100,
      y: 150,
      size: 5,
      opacity: 0.8,
      rotation: 0,
      color: "#F9A8D4",
      type: "petal",
    });

    expect(context.save).toHaveBeenCalledBefore(context.restore);
  });
});
