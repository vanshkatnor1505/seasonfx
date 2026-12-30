
import { describe, it, expect, vi } from "vitest";

import { Particle } from "../src/core/Particle.js";

import {
  createSnowflake,
  drawSnowflake,
  WINTER_PARTICLE_TYPES,
  WINTER_COLORS
} from "../src/seasons/winter.js";

describe("Winter", () => {
  it("should create a Particle instance", () => {
    const snowflake = createSnowflake({
      width: 800,
      height: 600
    });

    expect(snowflake).toBeInstanceOf(Particle);
  });

  it("should generate particles within canvas boundaries", () => {
    const snowflake = createSnowflake({
      width: 800,
      height: 600
    });

    expect(snowflake.x).toBeGreaterThanOrEqual(0);
    expect(snowflake.x).toBeLessThanOrEqual(800);
    expect(snowflake.y).toBeGreaterThanOrEqual(0);
    expect(snowflake.y).toBeLessThanOrEqual(600);
  });

  it("should assign valid snowflake properties", () => {
    const snowflake = createSnowflake({
      width: 800,
      height: 600
    });

    expect(snowflake.vy).toBeGreaterThanOrEqual(20);
    expect(snowflake.vy).toBeLessThan(60);
    expect(snowflake.size).toBeGreaterThanOrEqual(1);
    expect(snowflake.size).toBeLessThan(6);
    expect(snowflake.opacity).toBeGreaterThanOrEqual(0.4);
    expect(snowflake.opacity).toBeLessThan(0.9);
    expect(WINTER_COLORS).toContain(snowflake.color);
    expect(WINTER_PARTICLE_TYPES).toContain(snowflake.type);
  });

  it("should reject invalid canvas dimensions", () => {
    expect(() => createSnowflake({
      width: 0,
      height: 600
    })).toThrow(RangeError);
  });

  it("should reject invalid random functions", () => {
    expect(() => createSnowflake({
      width: 800,
      height: 600,
      random: 123
    })).toThrow(TypeError);
  });

  it("should reject invalid particle types", () => {
    expect(() => createSnowflake({
      width: 800,
      height: 600,
      particleTypes: ["invalid"]
    })).toThrow(TypeError);
  });

  it("should support a selected particle type", () => {
    const snowflake = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0,
      particleTypes: ["dendritic"]
    });

    expect(snowflake.type).toBe("dendritic");
  });

  it.each(WINTER_PARTICLE_TYPES)(
    "should create %s snowflakes",
    (type) => {
      const snowflake = createSnowflake({
        width: 800,
        height: 600,
        particleTypes: [type]
      });

      expect(snowflake.type).toBe(type);
    }
  );

  it("should draw a classic snowflake", () => {
    const context = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      arc: vi.fn()
    };

    const snowflake = createSnowflake({
      width: 800,
      height: 600,
      particleTypes: ["classic"]
    });

    drawSnowflake(context, snowflake);

    expect(context.translate).toHaveBeenCalled();
    expect(context.beginPath).toHaveBeenCalled();
    expect(context.lineTo).toHaveBeenCalledTimes(6);
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("should draw dendritic snowflakes", () => {
    const context = createMockContext();

    drawSnowflake(context, {
      x: 10,
      y: 10,
      size: 5,
      opacity: 0.8,
      rotation: 0,
      color: "#FFFFFF",
      type: "dendritic"
    });

    expect(context.lineTo).toHaveBeenCalledTimes(30);
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("should draw stellar snowflakes", () => {
    const context = createMockContext();

    drawSnowflake(context, {
      x: 10,
      y: 10,
      size: 5,
      opacity: 0.8,
      rotation: 0,
      color: "#FFFFFF",
      type: "stellar"
    });

    expect(context.lineTo).toHaveBeenCalledTimes(18);
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("should draw soft snowflakes", () => {
    const context = createMockContext();

    drawSnowflake(context, {
      x: 10,
      y: 10,
      size: 2,
      opacity: 0.8,
      rotation: 0,
      color: "#FFFFFF",
      type: "soft"
    });

    expect(context.arc).toHaveBeenCalledOnce();
    expect(context.fill).toHaveBeenCalledOnce();
    expect(context.stroke).not.toHaveBeenCalled();
  });
});

function createMockContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn()
  };
}
