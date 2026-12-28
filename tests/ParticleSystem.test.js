
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Particle } from "../src/core/Particle.js";
import { ParticleSystem } from "../src/core/ParticleSystem.js";

describe("ParticleSystem", () => {
  let canvas;
  let context;
  let callbacks;
  let nextId;

  function setupMocks() {
    callbacks = new Map();
    nextId = 1;

    context = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn()
    };

    canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context)
    };

    vi.stubGlobal("devicePixelRatio", 1);

    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback) => {
        const id = nextId++;
        callbacks.set(id, callback);
        return id;
      })
    );

    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id) => callbacks.delete(id))
    );
  }

  function runNextFrame(timestamp) {
    const entry = callbacks.entries().next().value;

    if (!entry) {
      throw new Error("No scheduled animation frame");
    }

    const [id, callback] = entry;

    callbacks.delete(id);
    callback(timestamp);
  }

  beforeEach(setupMocks);

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should require a canvas", () => {
    expect(
      () => new ParticleSystem({
        drawParticle: vi.fn()
      })
    ).toThrow(TypeError);
  });

  it("should require a drawParticle function", () => {
    expect(
      () => new ParticleSystem({
        canvas
      })
    ).toThrow(TypeError);
  });

  it("should initialize its components", () => {
    const system = new ParticleSystem({
      canvas,
      drawParticle: vi.fn()
    });

    expect(system.engine.count).toBe(0);
    expect(system.isRunning).toBe(false);
    expect(system.isPaused).toBe(false);
  });

  it("should add particles", () => {
    const system = new ParticleSystem({
      canvas,
      drawParticle: vi.fn()
    });

    const particle = new Particle();

    expect(system.addParticle(particle)).toBe(true);
    expect(system.particleCount).toBe(1);
  });

  it("should spawn particles", () => {
    const system = new ParticleSystem({
      canvas,
      drawParticle: vi.fn()
    });

    const spawned = system.spawn(
      () => new Particle(),
      5
    );

    expect(spawned).toBe(5);
    expect(system.particleCount).toBe(5);
  });

  it("should update and render particles on animation frames", () => {
    const drawParticle = vi.fn();

    const system = new ParticleSystem({
      canvas,
      drawParticle
    });

    const particle = new Particle({
      x: 0,
      vx: 10
    });

    system.addParticle(particle);
    system.start();

    runNextFrame(1000);
    runNextFrame(1100);

    expect(particle.x).toBeCloseTo(0.5);
    expect(drawParticle).toHaveBeenCalled();
    expect(context.clearRect).toHaveBeenCalled();

    system.destroy();
  });

  it("should pause and resume animation", () => {
    const system = new ParticleSystem({
      canvas,
      drawParticle: vi.fn()
    });

    system.start();
    system.pause();

    expect(system.isPaused).toBe(true);
    expect(callbacks.size).toBe(0);

    system.resume();

    expect(system.isRunning).toBe(true);
    expect(system.isPaused).toBe(false);
    expect(callbacks.size).toBe(1);

    system.destroy();
  });

  it("should clear all particles", () => {
    const system = new ParticleSystem({
      canvas,
      drawParticle: vi.fn()
    });

    system.spawn(() => new Particle(), 3);
    system.clear();

    expect(system.particleCount).toBe(0);
    expect(context.clearRect).toHaveBeenCalled();
  });

  it("should destroy the system", () => {
    const system = new ParticleSystem({
      canvas,
      drawParticle: vi.fn()
    });

    system.spawn(() => new Particle(), 3);
    system.start();
    system.destroy();

    expect(system.isRunning).toBe(false);
    expect(system.particleCount).toBe(0);
    expect(callbacks.size).toBe(0);
  });
});
