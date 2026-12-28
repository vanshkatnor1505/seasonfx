
import { describe, it, expect, vi } from "vitest";
import { Particle } from "../src/core/Particle.js";
import {
  createSnowflake,
  drawSnowflake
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
    expect(snowflake.size).toBeGreaterThanOrEqual(2);
    expect(snowflake.size).toBeLessThan(6);
    expect(snowflake.opacity).toBeGreaterThanOrEqual(0.4);
    expect(snowflake.opacity).toBeLessThan(0.9);
    expect(snowflake.color).toBe("#FFFFFF");
  });

  it("should reject invalid canvas dimensions", () => {
    expect(() => createSnowflake({
      width: 0,
      height: 600
    })).toThrow(RangeError);
  });

  it("should draw a snowflake", () => {
    const context = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn()
    };

    const snowflake = createSnowflake({
      width: 800,
      height: 600
    });

    drawSnowflake(context, snowflake);

    expect(context.translate).toHaveBeenCalled();
    expect(context.beginPath).toHaveBeenCalled();
    expect(context.lineTo).toHaveBeenCalledTimes(6);
    expect(context.stroke).toHaveBeenCalledOnce();
  });
});
