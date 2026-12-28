
import { describe, it, expect } from "vitest";
import { Particle } from "../src/core/Particle.js";
import { ParticleEngine } from "../src/core/ParticleEngine.js";

describe("ParticleEngine", () => {
  it("should initialize with default settings", () => {
    const engine = new ParticleEngine();

    expect(engine.count).toBe(0);
    expect(engine.maxParticles).toBe(500);
  });

  it("should add a particle", () => {
    const engine = new ParticleEngine();
    const particle = new Particle();

    expect(engine.addParticle(particle)).toBe(true);
    expect(engine.count).toBe(1);
  });

  it("should reject invalid particle objects", () => {
    const engine = new ParticleEngine();

    expect(() => engine.addParticle({})).toThrow(TypeError);
  });

  it("should respect maximum particle limit", () => {
    const engine = new ParticleEngine({ maxParticles: 2 });

    engine.addParticle(new Particle());
    engine.addParticle(new Particle());

    expect(engine.addParticle(new Particle())).toBe(false);
    expect(engine.count).toBe(2);
  });

  it("should spawn multiple particles", () => {
    const engine = new ParticleEngine();

    const spawned = engine.spawn(
      () => new Particle(),
      10
    );

    expect(spawned).toBe(10);
    expect(engine.count).toBe(10);
  });

  it("should update all particles", () => {
    const engine = new ParticleEngine();

    const particle = new Particle({
      x: 100,
      y: 100,
      vx: 20,
      vy: 10
    });

    engine.addParticle(particle);
    engine.update(1);

    expect(particle.x).toBe(120);
    expect(particle.y).toBe(110);
  });

  it("should remove expired particles", () => {
    const engine = new ParticleEngine();

    engine.addParticle(new Particle({ life: 0.5 }));
    engine.addParticle(new Particle({ life: 5 }));

    engine.update(1);

    expect(engine.count).toBe(1);
  });

  it("should clear all particles", () => {
    const engine = new ParticleEngine();

    engine.spawn(() => new Particle(), 10);
    engine.clear();

    expect(engine.count).toBe(0);
  });

  it("should reject invalid deltaTime", () => {
    const engine = new ParticleEngine();

    expect(() => engine.update(-1)).toThrow(RangeError);
    expect(() => engine.update(Infinity)).toThrow(RangeError);
  });

  it("should respect the maximum limit while spawning", () => {
    const engine = new ParticleEngine({ maxParticles: 3 });

    const spawned = engine.spawn(
      () => new Particle(),
      10
    );

    expect(spawned).toBe(3);
    expect(engine.count).toBe(3);
  });
});
