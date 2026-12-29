
import { describe, it, expect, vi } from "vitest";

import {
  SUMMER_COLORS,
  SUMMER_PARTICLE_TYPES,
  createSummerParticle,
  drawSummerParticle
} from "../src/seasons/summer.js";

describe("Summer constants", () => {
  it("should export valid summer colors", () => {
    expect(SUMMER_COLORS.length).toBeGreaterThan(0);

    for (const color of SUMMER_COLORS) {
      expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("should export supported particle types", () => {
    expect(SUMMER_PARTICLE_TYPES).toEqual(["pollen", "glow"]);
  });
});

describe("createSummerParticle", () => {
  it("should create a particle within canvas dimensions", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600
    });

    expect(particle.x).toBeGreaterThanOrEqual(0);
    expect(particle.x).toBeLessThan(800);
    expect(particle.y).toBeGreaterThanOrEqual(0);
    expect(particle.y).toBeLessThan(600);
  });

  it("should create a pollen particle when requested", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
      particleTypes: ["pollen"]
    });

    expect(particle.particleType).toBe("pollen");
    expect(particle.size).toBeGreaterThanOrEqual(1.5);
    expect(particle.size).toBeLessThan(4);
  });

  it("should create a glow particle when requested", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
      particleTypes: ["glow"]
    });

    expect(particle.particleType).toBe("glow");
    expect(particle.size).toBeGreaterThanOrEqual(3);
    expect(particle.size).toBeLessThan(8);
  });

  it("should create a supported particle type", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600
    });

    expect(SUMMER_PARTICLE_TYPES).toContain(particle.particleType);
  });

  it("should assign a valid color", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600
    });

    expect(SUMMER_COLORS).toContain(particle.color);
  });

  it("should initialize floating properties", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600
    });

    expect(particle.drift).toBeGreaterThanOrEqual(0.5);
    expect(particle.floatSpeed).toBeGreaterThanOrEqual(0.7);
    expect(particle.phase).toBeGreaterThanOrEqual(0);
  });

  it("should support deterministic random values", () => {
    const particle = createSummerParticle({
      width: 800,
      height: 600,
      random: () => 0.5,
      particleTypes: ["pollen"]
    });

    expect(particle.x).toBe(400);
    expect(particle.y).toBe(300);
    expect(particle.particleType).toBe("pollen");
  });

  it("should reject invalid width", () => {
    expect(() =>
      createSummerParticle({ width: 0, height: 600 })
    ).toThrow(RangeError);
  });

  it("should reject invalid height", () => {
    expect(() =>
      createSummerParticle({ width: 800, height: -1 })
    ).toThrow(RangeError);
  });

  it("should reject invalid random function", () => {
    expect(() =>
      createSummerParticle({
        width: 800,
        height: 600,
        random: "invalid"
      })
    ).toThrow(TypeError);
  });

  it("should reject invalid particle types", () => {
    expect(() =>
      createSummerParticle({
        width: 800,
        height: 600,
        particleTypes: ["invalid"]
      })
    ).toThrow(TypeError);
  });

  it("should reject an empty particle type array", () => {
    expect(() =>
      createSummerParticle({
        width: 800,
        height: 600,
        particleTypes: []
      })
    ).toThrow(TypeError);
  });
});

describe("drawSummerParticle", () => {
  function createMockContext() {
    return {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      ellipse: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn()
    };
  }

  it("should draw pollen particles", () => {
    const context = createMockContext();

    drawSummerParticle(context, {
      x: 10,
      y: 20,
      size: 3,
      opacity: 0.8,
      rotation: 0,
      color: "#FBBF24",
      particleType: "pollen"
    });

    expect(context.ellipse).toHaveBeenCalled();
    expect(context.fill).toHaveBeenCalled();
    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("should draw glow particles", () => {
    const context = createMockContext();

    drawSummerParticle(context, {
      x: 10,
      y: 20,
      size: 5,
      opacity: 0.8,
      rotation: 0,
      color: "#FBBF24",
      particleType: "glow"
    });

    expect(context.arc).toHaveBeenCalled();
    expect(context.fill).toHaveBeenCalled();
  });

  it("should apply particle glow", () => {
    const context = createMockContext();

    drawSummerParticle(context, {
      x: 10,
      y: 20,
      size: 5,
      opacity: 0.8,
      rotation: 0,
      color: "#FBBF24",
      particleType: "glow"
    });

    expect(context.shadowColor).toBe("#FBBF24");
    expect(context.shadowBlur).toBe(15);
  });

  it("should restore context when drawing fails", () => {
    const context = createMockContext();

    context.arc.mockImplementation(() => {
      throw new Error("Canvas error");
    });

    expect(() =>
      drawSummerParticle(context, {
        x: 10,
        y: 20,
        size: 5,
        opacity: 0.8,
        rotation: 0,
        color: "#FBBF24",
        particleType: "glow"
      })
    ).toThrow("Canvas error");

    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("should reject unsupported particle types", () => {
    const context = createMockContext();

    expect(() =>
      drawSummerParticle(context, {
        x: 10,
        y: 20,
        size: 5,
        opacity: 1,
        rotation: 0,
        color: "#FBBF24",
        particleType: "unsupported"
      })
    ).toThrow(RangeError);
  });
});
