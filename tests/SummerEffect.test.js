
import { describe, it, expect, vi, beforeEach } from "vitest";

import { SummerEffect } from "../src/seasons/SummerEffect.js";

function createCanvas(width = 800, height = 600) {
  const context = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn()
  };

  return {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    getContext: vi.fn(() => context),
    getBoundingClientRect: vi.fn(() => ({
      width,
      height
    })),
    context
  };
}

describe("SummerEffect", () => {
  let canvas;
  let effect;

  beforeEach(() => {
    canvas = createCanvas();

    effect = new SummerEffect({
      canvas,
      random: () => 0.5
    });
  });

  it("should initialize with default settings", () => {
    expect(effect.intensity).toBe(50);
    expect(effect.speed).toBe(1);
    expect(effect.wind).toBe(0);
    expect(effect.width).toBe(800);
    expect(effect.height).toBe(600);
  });

  it("should populate particles according to intensity", () => {
    expect(effect.particleCount).toBe(100);
  });

  it("should increase particle count when intensity increases", () => {
    effect.setIntensity(80);

    expect(effect.particleCount).toBe(160);
  });

  it("should decrease particle count when intensity decreases", () => {
    effect.setIntensity(20);

    expect(effect.particleCount).toBe(40);
  });

  it("should respect maximum particle count", () => {
    const limited = new SummerEffect({
      canvas: createCanvas(),
      intensity: 100,
      maxParticles: 20,
      random: () => 0.5
    });

    expect(limited.particleCount).toBe(20);

    limited.destroy();
  });

  it("should update particle speed", () => {
    effect.setSpeed(2);

    expect(effect.speed).toBe(2);
  });

  it("should update wind", () => {
    effect.setWind(15);

    expect(effect.wind).toBe(15);
  });

  it("should update particle colors", () => {
    effect.setColors(["#FF0000"]);

    expect(
      effect.system.engine.particles.every(
        (particle) => particle.color === "#FF0000"
      )
    ).toBe(true);
  });

  it("should update particle types", () => {
    effect.setParticleTypes(["glow"]);

    expect(
      effect.system.engine.particles.every(
        (particle) => particle.particleType === "glow"
      )
    ).toBe(true);
  });

  it("should update floating movement over time", () => {
    const particle = effect.system.engine.particles[0];

    const initialPhase = particle.phase;

    effect.updateParticles(0.1);

    expect(particle.phase).toBeGreaterThan(initialPhase);
  });

  it("should preserve position when delta time is zero", () => {
    const particle = effect.system.engine.particles[0];

    const initialX = particle.x;
    const initialY = particle.y;
    const initialPhase = particle.phase;

    effect.updateParticles(0);

    expect(particle.x).toBe(initialX);
    expect(particle.y).toBe(initialY);
    expect(particle.phase).toBe(initialPhase);
  });

  it("should wrap particles vertically", () => {
    const particle = effect.system.engine.particles[0];

    particle.y = -particle.size - 1;

    effect.updateParticles(0);

    expect(particle.y).toBeGreaterThan(effect.height);
  });

  it("should wrap particles horizontally", () => {
    const particle = effect.system.engine.particles[0];

    particle.x = -particle.size - 1;

    effect.updateParticles(0);

    expect(particle.x).toBeGreaterThan(effect.width);
  });

  it("should resize the canvas", () => {
    effect.resize(1000, 700);

    expect(effect.width).toBe(1000);
    expect(effect.height).toBe(700);
  });

  it("should start and pause the animation", () => {
    effect.start();

    expect(effect.isRunning).toBe(true);

    effect.pause();

    expect(effect.isPaused).toBe(true);
  });

  it("should destroy safely", () => {
    effect.destroy();

    expect(effect.isDestroyed).toBe(true);

    expect(() => effect.destroy()).not.toThrow();
  });

  it("should reject missing canvas", () => {
    expect(() => new SummerEffect()).toThrow(TypeError);
  });

  it("should reject invalid intensity", () => {
    expect(
      () => new SummerEffect({
        canvas: createCanvas(),
        intensity: 101
      })
    ).toThrow(RangeError);
  });

  it("should reject invalid speed", () => {
    expect(
      () => new SummerEffect({
        canvas: createCanvas(),
        speed: 0
      })
    ).toThrow(RangeError);
  });

  it("should reject invalid wind", () => {
    expect(
      () => new SummerEffect({
        canvas: createCanvas(),
        wind: Infinity
      })
    ).toThrow(RangeError);
  });

  it("should reject invalid maximum particles", () => {
    expect(
      () => new SummerEffect({
        canvas: createCanvas(),
        maxParticles: 0
      })
    ).toThrow(RangeError);
  });

  it("should reject invalid colors", () => {
    expect(
      () => new SummerEffect({
        canvas: createCanvas(),
        colors: []
      })
    ).toThrow(TypeError);
  });

  it("should reject invalid particle types", () => {
    expect(
      () => new SummerEffect({
        canvas: createCanvas(),
        particleTypes: ["invalid"]
      })
    ).toThrow(TypeError);
  });

  it("should reject invalid resize dimensions", () => {
    expect(() => effect.resize(0, 600)).toThrow(RangeError);
  });

  it("should reject starting after destruction", () => {
    effect.destroy();

    expect(() => effect.start()).toThrow();
  });
});
