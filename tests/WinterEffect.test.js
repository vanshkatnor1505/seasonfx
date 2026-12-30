import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { WinterEffect } from "../src/seasons/WinterEffect.js";

describe("WinterEffect", () => {
  let canvas;
  let context;
  let callbacks;
  let nextId;

  beforeEach(() => {
    callbacks = new Map();
    nextId = 1;

    context = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
    };

    canvas = {
      width: 800,
      height: 600,
      clientWidth: 800,
      clientHeight: 600,
      getContext: vi.fn(() => context),
      getBoundingClientRect: vi.fn(() => ({
        width: 800,
        height: 600,
      })),
    };

    vi.stubGlobal("devicePixelRatio", 1);

    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback) => {
        const id = nextId++;
        callbacks.set(id, callback);
        return id;
      }),
    );

    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id) => callbacks.delete(id)),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should initialize with snow particles", () => {
    const effect = new WinterEffect({
      canvas,
      intensity: 50,
      maxParticles: 100,
    });

    expect(effect.particleCount).toBe(50);

    effect.destroy();
  });

  it("should initialize with selected particle types", () => {
    const effect = new WinterEffect({
      canvas,
      particleTypes: ["dendritic"],
    });

    expect(
      effect.system.engine.particles.every(
        (particle) => particle.type === "dendritic",
      ),
    ).toBe(true);

    effect.destroy();
  });

  it("should update existing particles when particle types change", () => {
    const effect = new WinterEffect({
      canvas,
      particleTypes: ["classic"],
    });

    effect.setParticleTypes(["soft"]);

    expect(
      effect.system.engine.particles.every(
        (particle) => particle.type === "soft",
      ),
    ).toBe(true);

    effect.destroy();
  });

  it("should use updated particle types for newly created particles", () => {
    const effect = new WinterEffect({ canvas });

    effect.setParticleTypes(["stellar"]);

    const particle = effect.createParticle();

    expect(particle.type).toBe("stellar");

    effect.destroy();
  });

  it("should reject invalid particle types", () => {
    expect(
      () =>
        new WinterEffect({
          canvas,
          particleTypes: ["invalid"],
        }),
    ).toThrow(TypeError);

    const effect = new WinterEffect({ canvas });

    expect(() => effect.setParticleTypes([])).toThrow(TypeError);

    effect.destroy();
  });

  it("should respect maximum particle capacity", () => {
    const effect = new WinterEffect({
      canvas,
      intensity: 100,
      maxParticles: 40,
    });

    expect(effect.particleCount).toBe(40);

    effect.destroy();
  });

  it("should reject invalid intensity", () => {
    expect(
      () =>
        new WinterEffect({
          canvas,
          intensity: 150,
        }),
    ).toThrow(RangeError);
  });

  it("should reject invalid speed", () => {
    expect(
      () =>
        new WinterEffect({
          canvas,
          speed: 0,
        }),
    ).toThrow(RangeError);
  });

  it("should start and stop animation", () => {
    const effect = new WinterEffect({ canvas });

    effect.start();

    expect(effect.isRunning).toBe(true);
    expect(callbacks.size).toBe(1);

    effect.stop();

    expect(effect.isRunning).toBe(false);
    expect(callbacks.size).toBe(0);

    effect.destroy();
  });

  it("should pause and resume animation", () => {
    const effect = new WinterEffect({ canvas });

    effect.start();
    effect.pause();

    expect(effect.system.isPaused).toBe(true);

    effect.resume();

    expect(effect.isRunning).toBe(true);
    expect(effect.system.isPaused).toBe(false);

    effect.destroy();
  });

  it("should recycle particles that leave the bottom", () => {
    const effect = new WinterEffect({
      canvas,
      intensity: 100,
      maxParticles: 10,
    });

    const particle = effect.system.engine.particles[0];

    particle.y = 700;

    effect.updateParticles();

    expect(particle.y).toBeLessThan(0);
    expect(effect.particleCount).toBe(10);

    effect.destroy();
  });

  it("should resize the canvas", () => {
    const effect = new WinterEffect({ canvas });

    effect.resize(1200, 900);

    expect(canvas.width).toBe(1200);
    expect(canvas.height).toBe(900);

    effect.destroy();
  });

  it("should destroy safely", () => {
    const effect = new WinterEffect({ canvas });

    effect.start();
    effect.destroy();
    effect.destroy();

    expect(effect.isDestroyed).toBe(true);
    expect(effect.isRunning).toBe(false);
    expect(effect.particleCount).toBe(0);
    expect(callbacks.size).toBe(0);
  });

  // Theme color tests

  it("should initialize particles with the supplied color", () => {
    const effect = new WinterEffect({
      canvas,
      color: "#64748B",
    });

    expect(
      effect.system.engine.particles.every(
        (particle) => particle.color === "#64748B",
      ),
    ).toBe(true);

    effect.destroy();
  });

  it("should update existing particle colors", () => {
    const effect = new WinterEffect({ canvas });

    effect.setColor("#64748B");

    expect(
      effect.system.engine.particles.every(
        (particle) => particle.color === "#64748B",
      ),
    ).toBe(true);

    expect(effect.color).toBe("#64748B");

    effect.destroy();
  });

  it("should use the updated color for newly created particles", () => {
    const effect = new WinterEffect({ canvas });

    effect.setColor("#64748B");

    const particle = effect.createParticle();

    expect(particle.color).toBe("#64748B");

    effect.destroy();
  });

  it("should reject an invalid color", () => {
    const effect = new WinterEffect({ canvas });

    expect(() => effect.setColor("")).toThrow(TypeError);

    effect.destroy();
  });
});
