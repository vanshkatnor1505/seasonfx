
import { describe, it, expect, vi } from "vitest";

import { Particle } from "../src/core/Particle.js";

import {
  MONSOON_PARTICLE_TYPES,
  MONSOON_COLORS,
  createMonsoonParticle,
  drawMonsoonParticle,
} from "../src/seasons/monsoon.js";

function createRandom(value = 0.5) {
  return () => value;
}

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
  };
}

describe("Monsoon particle constants", () => {
  it("exposes the supported particle types", () => {
    expect(MONSOON_PARTICLE_TYPES).toEqual([
      "rain",
      "drizzle",
      "splash",
      "mist",
    ]);
  });

  it("exposes valid color values", () => {
    expect(MONSOON_COLORS).toHaveLength(5);

    for (const color of MONSOON_COLORS) {
      expect(color).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});

describe("createMonsoonParticle", () => {
  it("creates a Particle instance", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(particle).toBeInstanceOf(Particle);
  });

  it("initializes generic particle velocity to zero", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(particle.vx).toBe(0);
    expect(particle.vy).toBe(0);
  });

  it("initializes infinite generic particle lifetime", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(particle.life).toBe(Infinity);
    expect(particle.maxLife).toBe(Infinity);
  });

  it("assigns monsoon-specific particle properties", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
    });

    expect(MONSOON_PARTICLE_TYPES).toContain(particle.type);
    expect(particle.depth).toBeGreaterThanOrEqual(0.35);
    expect(particle.depth).toBeLessThanOrEqual(1);
    expect(particle.age).toBe(0);
    expect(particle.color).toBeOneOf(MONSOON_COLORS);
    expect(particle.baseMotionX).toBe(particle.motionX);
    expect(particle.baseMotionY).toBe(particle.motionY);
  });

  it("selects rain when the random value falls in the rain weight range", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0),
    });

    expect(particle.type).toBe("rain");
  });

  it("selects drizzle when its weighted range is reached", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0.8),
    });

    expect(particle.type).toBe("drizzle");
  });

  it("selects mist when its weighted range is reached", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0.95),
    });

    expect(particle.type).toBe("mist");
  });

  it("selects splash when its weighted range is reached", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0.99),
    });

    expect(particle.type).toBe("splash");
  });

  it("creates rain particles with downward motion", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0),
      particleTypes: ["rain"],
    });

    expect(particle.motionY).toBeGreaterThan(0);
    expect(particle.motionX).toBeGreaterThanOrEqual(-65);
    expect(particle.motionX).toBeLessThanOrEqual(65);
    expect(particle.duration).toBe(Infinity);
  });

  it("creates drizzle particles with slower downward motion", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0),
      particleTypes: ["drizzle"],
    });

    expect(particle.motionY).toBeGreaterThanOrEqual(260);
    expect(particle.motionY).toBeLessThanOrEqual(480);
    expect(particle.duration).toBe(Infinity);
  });

  it("creates splash particles with upward motion and finite duration", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0),
      particleTypes: ["splash"],
    });

    expect(particle.motionY).toBeLessThan(0);
    expect(particle.duration).toBeGreaterThanOrEqual(0.25);
    expect(particle.duration).toBeLessThanOrEqual(0.55);
    expect(particle.y).toBeGreaterThan(585);
    expect(particle.y).toBeLessThanOrEqual(597);
  });

  it("creates mist particles with finite duration and subtle movement", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0),
      particleTypes: ["mist"],
    });

    expect(particle.duration).toBeGreaterThanOrEqual(7);
    expect(particle.duration).toBeLessThanOrEqual(14);
    expect(particle.size).toBeGreaterThanOrEqual(18);
    expect(particle.size).toBeLessThanOrEqual(48);
    expect(Math.abs(particle.motionX)).toBeLessThanOrEqual(12);
    expect(Math.abs(particle.motionY)).toBeLessThanOrEqual(5);
  });

  it("restricts particle generation to the supplied types", () => {
    const particle = createMonsoonParticle({
      width: 800,
      height: 600,
      random: createRandom(0.5),
      particleTypes: ["mist"],
    });

    expect(particle.type).toBe("mist");
  });

  it("rejects invalid dimensions", () => {
    expect(() =>
      createMonsoonParticle({
        width: 0,
        height: 600,
      }),
    ).toThrow(RangeError);

    expect(() =>
      createMonsoonParticle({
        width: 800,
        height: -1,
      }),
    ).toThrow(RangeError);
  });

  it("rejects non-finite dimensions", () => {
    expect(() =>
      createMonsoonParticle({
        width: Infinity,
        height: 600,
      }),
    ).toThrow(RangeError);

    expect(() =>
      createMonsoonParticle({
        width: 800,
        height: NaN,
      }),
    ).toThrow(RangeError);
  });

  it("rejects a non-function random source", () => {
    expect(() =>
      createMonsoonParticle({
        width: 800,
        height: 600,
        random: 10,
      }),
    ).toThrow(TypeError);
  });

  it("rejects an empty particle type list", () => {
    expect(() =>
      createMonsoonParticle({
        width: 800,
        height: 600,
        particleTypes: [],
      }),
    ).toThrow(TypeError);
  });

  it("rejects unsupported particle types", () => {
    expect(() =>
      createMonsoonParticle({
        width: 800,
        height: 600,
        particleTypes: ["snow"],
      }),
    ).toThrow(TypeError);
  });

  it("rejects random values outside the valid range", () => {
    for (const value of [-0.1, 1, NaN, Infinity]) {
      expect(() =>
        createMonsoonParticle({
          width: 800,
          height: 600,
          random: createRandom(value),
        }),
      ).toThrow(RangeError);
    }
  });
});

describe("drawMonsoonParticle", () => {
  it("does nothing when context or particle is missing", () => {
    const context = createContext();

    drawMonsoonParticle(null, {});
    drawMonsoonParticle(context, null);

    expect(context.save).not.toHaveBeenCalled();
    expect(context.restore).not.toHaveBeenCalled();
  });

  it("wraps particle rendering in save and restore", () => {
    const context = createContext();

    drawMonsoonParticle(context, {
      type: "mist",
      x: 100,
      y: 200,
      size: 20,
      opacity: 0.05,
      color: "#FFFFFF",
    });

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("draws rain as a line", () => {
    const context = createContext();

    drawMonsoonParticle(context, {
      type: "rain",
      x: 100,
      y: 200,
      size: 1,
      depth: 1,
      opacity: 0.5,
      color: "#FFFFFF",
    });

    expect(context.beginPath).toHaveBeenCalledOnce();
    expect(context.moveTo).toHaveBeenCalledWith(100, 200);
    expect(context.lineTo).toHaveBeenCalledOnce();
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("draws drizzle as a shorter rain line", () => {
    const context = createContext();

    drawMonsoonParticle(context, {
      type: "drizzle",
      x: 100,
      y: 200,
      size: 1,
      depth: 1,
      opacity: 0.3,
      color: "#FFFFFF",
    });

    expect(context.lineTo).toHaveBeenCalledWith(
      100,
      191,
    );
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("draws a splash ripple and airborne droplet", () => {
    const context = createContext();

    drawMonsoonParticle(context, {
      type: "splash",
      x: 100,
      y: 200,
      size: 2,
      age: 0.1,
      duration: 0.5,
      opacity: 0.5,
      color: "#FFFFFF",
      motionX: 10,
    });

    expect(context.ellipse).toHaveBeenCalledOnce();
    expect(context.arc).toHaveBeenCalledOnce();
    expect(context.stroke).toHaveBeenCalledOnce();
    expect(context.fill).toHaveBeenCalledOnce();
  });

  it("stops drawing the airborne droplet after its animation threshold", () => {
    const context = createContext();

    drawMonsoonParticle(context, {
      type: "splash",
      x: 100,
      y: 200,
      size: 2,
      age: 0.4,
      duration: 0.5,
      opacity: 0.5,
      color: "#FFFFFF",
      motionX: 10,
    });

    expect(context.ellipse).toHaveBeenCalledOnce();
    expect(context.arc).not.toHaveBeenCalled();
    expect(context.fill).not.toHaveBeenCalled();
  });

  it("draws mist as a soft ellipse", () => {
    const context = createContext();

    drawMonsoonParticle(context, {
      type: "mist",
      x: 100,
      y: 200,
      size: 20,
      opacity: 0.05,
      color: "#FFFFFF",
    });

    expect(context.ellipse).toHaveBeenCalledOnce();
    expect(context.fill).toHaveBeenCalledOnce();
  });

  it("does not draw unknown particle types", () => {
    const context = createContext();

    drawMonsoonParticle(context, {
      type: "unknown",
    });

    expect(context.beginPath).not.toHaveBeenCalled();
    expect(context.stroke).not.toHaveBeenCalled();
    expect(context.fill).not.toHaveBeenCalled();
    expect(context.restore).toHaveBeenCalledOnce();
  });
});
