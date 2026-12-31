
import { describe, it, expect, beforeEach, vi } from "vitest";
import { ParticleEngine } from "../src/core/ParticleEngine.js";
import { Particle } from "../src/core/Particle.js";

describe("ParticleEngine", () => {
  let engine;

  beforeEach(() => {
    engine = new ParticleEngine();
  });

  // Constructor
  describe("constructor", () => {
    it("should create an instance", () => {
      expect(engine).toBeInstanceOf(ParticleEngine);
    });

    it("should use the default maximum particle capacity", () => {
      expect(engine.maxParticles).toBe(500);
    });

    it("should accept a custom maximum particle capacity", () => {
      const customEngine = new ParticleEngine({
        maxParticles: 100,
      });

      expect(customEngine.maxParticles).toBe(100);
    });

    it("should initialize with an empty particle array", () => {
      expect(engine.particles).toEqual([]);
      expect(engine.count).toBe(0);
    });

    it.each([0, -1, 1.5, NaN, Infinity, -Infinity, "100", null])(
      "should reject invalid maxParticles: %s",
      (maxParticles) => {
        expect(
          () => new ParticleEngine({ maxParticles })
        ).toThrow(RangeError);
      }
    );
  });

  // addParticle
  describe("addParticle", () => {
    it("should add a valid Particle instance", () => {
      const particle = new Particle();

      const result = engine.addParticle(particle);

      expect(result).toBe(true);
      expect(engine.particles).toContain(particle);
      expect(engine.count).toBe(1);
    });

    it("should preserve the particle instance", () => {
      const particle = new Particle({ x: 10, y: 20 });

      engine.addParticle(particle);

      expect(engine.particles[0]).toBe(particle);
    });

    it("should accept multiple particles", () => {
      const particles = [
        new Particle(),
        new Particle(),
        new Particle(),
      ];

      particles.forEach((particle) => {
        expect(engine.addParticle(particle)).toBe(true);
      });

      expect(engine.count).toBe(3);
    });

    it("should reject a non-Particle object", () => {
      expect(() => engine.addParticle({})).toThrow(TypeError);
    });

    it("should reject null", () => {
      expect(() => engine.addParticle(null)).toThrow(TypeError);
    });

    it("should reject undefined", () => {
      expect(() => engine.addParticle(undefined)).toThrow(TypeError);
    });

    it("should return false when capacity is reached", () => {
      const limitedEngine = new ParticleEngine({
        maxParticles: 2,
      });

      expect(limitedEngine.addParticle(new Particle())).toBe(true);
      expect(limitedEngine.addParticle(new Particle())).toBe(true);
      expect(limitedEngine.addParticle(new Particle())).toBe(false);

      expect(limitedEngine.count).toBe(2);
    });

    it("should not modify particles when capacity is reached", () => {
      const limitedEngine = new ParticleEngine({
        maxParticles: 1,
      });

      const first = new Particle();
      const second = new Particle();

      limitedEngine.addParticle(first);

      const result = limitedEngine.addParticle(second);

      expect(result).toBe(false);
      expect(limitedEngine.particles).toEqual([first]);
    });

    it("should allow adding particles after capacity becomes available", () => {
      const limitedEngine = new ParticleEngine({
        maxParticles: 1,
      });

      limitedEngine.addParticle(new Particle());
      limitedEngine.clear();

      expect(limitedEngine.addParticle(new Particle())).toBe(true);
      expect(limitedEngine.count).toBe(1);
    });
  });

  // spawn
  describe("spawn", () => {
    it("should spawn one particle by default", () => {
      const factory = vi.fn(() => new Particle());

      const result = engine.spawn(factory);

      expect(result).toBe(1);
      expect(factory).toHaveBeenCalledTimes(1);
      expect(engine.count).toBe(1);
    });

    it("should spawn the requested number of particles", () => {
      const factory = () => new Particle();

      const result = engine.spawn(factory, 10);

      expect(result).toBe(10);
      expect(engine.count).toBe(10);
    });

    it("should pass the particle index to the factory", () => {
      const factory = vi.fn((index) => new Particle({ x: index }));

      engine.spawn(factory, 3);

      expect(factory).toHaveBeenNthCalledWith(1, 0);
      expect(factory).toHaveBeenNthCalledWith(2, 1);
      expect(factory).toHaveBeenNthCalledWith(3, 2);
    });

    it("should preserve particles returned by the factory", () => {
      const particles = [
        new Particle({ x: 10 }),
        new Particle({ x: 20 }),
      ];

      engine.spawn((index) => particles[index], 2);

      expect(engine.particles[0]).toBe(particles[0]);
      expect(engine.particles[1]).toBe(particles[1]);
    });

    it("should return zero when spawning zero particles", () => {
      const factory = vi.fn(() => new Particle());

      const result = engine.spawn(factory, 0);

      expect(result).toBe(0);
      expect(factory).not.toHaveBeenCalled();
      expect(engine.count).toBe(0);
    });

    it("should reject a non-function factory", () => {
      expect(() => engine.spawn(null, 1)).toThrow(TypeError);
      expect(() => engine.spawn({}, 1)).toThrow(TypeError);
    });

    it.each([-1, 1.5, NaN, Infinity, -Infinity, "2", null])(
      "should reject invalid spawn count: %s",
      (count) => {
        expect(
          () => engine.spawn(() => new Particle(), count)
        ).toThrow(RangeError);
      }
    );

    it("should reject a factory returning a non-Particle", () => {
      expect(() => engine.spawn(() => ({}), 1)).toThrow(TypeError);
    });

    it("should reject a factory returning null", () => {
      expect(() => engine.spawn(() => null, 1)).toThrow(TypeError);
    });

    it("should stop spawning when capacity is reached", () => {
      const limitedEngine = new ParticleEngine({
        maxParticles: 3,
      });

      const factory = vi.fn(() => new Particle());

      const result = limitedEngine.spawn(factory, 10);

      expect(result).toBe(3);
      expect(factory).toHaveBeenCalledTimes(3);
      expect(limitedEngine.count).toBe(3);
    });

    it("should respect existing particles when spawning", () => {
      const limitedEngine = new ParticleEngine({
        maxParticles: 3,
      });

      limitedEngine.addParticle(new Particle());

      const result = limitedEngine.spawn(
        () => new Particle(),
        5
      );

      expect(result).toBe(2);
      expect(limitedEngine.count).toBe(3);
    });

    it("should allow spawning after clearing", () => {
      const limitedEngine = new ParticleEngine({
        maxParticles: 2,
      });

      limitedEngine.spawn(() => new Particle(), 2);
      limitedEngine.clear();

      expect(limitedEngine.spawn(() => new Particle(), 2)).toBe(2);
      expect(limitedEngine.count).toBe(2);
    });

    it("should preserve already spawned particles if the factory throws", () => {
      const firstParticle = new Particle();

      const factory = vi.fn((index) => {
        if (index === 0) return firstParticle;
        throw new Error("Factory failed");
      });

      expect(() => engine.spawn(factory, 3)).toThrow("Factory failed");

      expect(engine.count).toBe(1);
      expect(engine.particles[0]).toBe(firstParticle);
    });

    it("should preserve already spawned particles if the factory returns an invalid value", () => {
      const firstParticle = new Particle();

      const factory = vi.fn((index) => {
        if (index === 0) return firstParticle;
        return {};
      });

      expect(() => engine.spawn(factory, 3)).toThrow(TypeError);

      expect(engine.count).toBe(1);
      expect(engine.particles[0]).toBe(firstParticle);
    });

    it("should not call the factory when the engine is already full", () => {
      const limitedEngine = new ParticleEngine({
        maxParticles: 1,
      });

      limitedEngine.addParticle(new Particle());

      const factory = vi.fn(() => new Particle());

      expect(limitedEngine.spawn(factory, 5)).toBe(0);
      expect(factory).not.toHaveBeenCalled();
    });
  });

  // update
  describe("update", () => {
    it("should update every particle", () => {
      const first = new Particle({ x: 0, vx: 10 });
      const second = new Particle({ x: 20, vx: 5 });

      engine.addParticle(first);
      engine.addParticle(second);

      engine.update(1);

      expect(first.x).toBe(10);
      expect(second.x).toBe(25);
    });

    it("should pass deltaTime to every particle", () => {
      const first = new Particle({ x: 0, vx: 10 });
      const second = new Particle({ x: 0, vx: 20 });

      const firstUpdate = vi.spyOn(first, "update");
      const secondUpdate = vi.spyOn(second, "update");

      engine.addParticle(first);
      engine.addParticle(second);

      engine.update(0.5);

      expect(firstUpdate).toHaveBeenCalledWith(0.5);
      expect(secondUpdate).toHaveBeenCalledWith(0.5);
    });

    it("should remove expired particles after updating", () => {
      const alive = new Particle({ life: 10 });
      const expired = new Particle({ life: 0.5 });

      engine.addParticle(alive);
      engine.addParticle(expired);

      engine.update(1);

      expect(engine.particles).toEqual([alive]);
      expect(engine.count).toBe(1);
    });

    it("should retain particles with infinite lifetime", () => {
      const particle = new Particle({ life: Infinity });

      engine.addParticle(particle);
      engine.update(100);

      expect(engine.particles).toContain(particle);
    });

    it("should accept zero deltaTime", () => {
      const particle = new Particle({
        x: 10,
        vx: 5,
        life: 5,
      });

      engine.addParticle(particle);
      engine.update(0);

      expect(particle.x).toBe(10);
      expect(particle.life).toBe(5);
      expect(engine.count).toBe(1);
    });

    it("should reject negative deltaTime", () => {
      expect(() => engine.update(-1)).toThrow(RangeError);
    });

    it.each([NaN, Infinity, -Infinity, "1", null, undefined])(
      "should reject invalid deltaTime: %s",
      (deltaTime) => {
        expect(() => engine.update(deltaTime)).toThrow(RangeError);
      }
    );

    it("should allow updating an empty engine", () => {
      expect(() => engine.update(1)).not.toThrow();
      expect(engine.count).toBe(0);
    });

    it("should remove multiple expired particles", () => {
      const first = new Particle({ life: 0.1 });
      const second = new Particle({ life: 0.2 });
      const third = new Particle({ life: 10 });

      engine.addParticle(first);
      engine.addParticle(second);
      engine.addParticle(third);

      engine.update(1);

      expect(engine.particles).toEqual([third]);
    });

    it("should preserve particle order after removing expired particles", () => {
      const first = new Particle({ life: 10 });
      const second = new Particle({ life: 0.1 });
      const third = new Particle({ life: 10 });

      engine.addParticle(first);
      engine.addParticle(second);
      engine.addParticle(third);

      engine.update(1);

      expect(engine.particles).toEqual([first, third]);
    });
  });

  // removeDeadParticles
  describe("removeDeadParticles", () => {
    it("should remove particles whose lifetime has expired", () => {
      const alive = new Particle({ life: 5 });
      const dead = new Particle({ life: 0 });

      engine.addParticle(alive);
      engine.addParticle(dead);

      engine.removeDeadParticles();

      expect(engine.particles).toEqual([alive]);
    });

    it("should retain particles with positive lifetime", () => {
      const first = new Particle({ life: 1 });
      const second = new Particle({ life: 10 });

      engine.addParticle(first);
      engine.addParticle(second);

      engine.removeDeadParticles();

      expect(engine.particles).toEqual([first, second]);
    });

    it("should retain particles with infinite lifetime", () => {
      const particle = new Particle();

      engine.addParticle(particle);
      engine.removeDeadParticles();

      expect(engine.particles).toEqual([particle]);
    });

    it("should replace the particle array with the filtered array", () => {
      const originalArray = engine.particles;

      engine.addParticle(new Particle({ life: 0 }));
      engine.removeDeadParticles();

      expect(engine.particles).not.toBe(originalArray);
    });

    it("should safely handle an empty engine", () => {
      expect(() => engine.removeDeadParticles()).not.toThrow();
      expect(engine.count).toBe(0);
    });
  });

  // clear
  describe("clear", () => {
    it("should remove all particles", () => {
      engine.spawn(() => new Particle(), 5);

      engine.clear();

      expect(engine.particles).toEqual([]);
      expect(engine.count).toBe(0);
    });

    it("should replace the particle array", () => {
      engine.addParticle(new Particle());

      const originalArray = engine.particles;

      engine.clear();

      expect(engine.particles).not.toBe(originalArray);
    });

    it("should allow clearing an already empty engine", () => {
      expect(() => engine.clear()).not.toThrow();
      expect(engine.count).toBe(0);
    });

    it("should allow adding particles after clearing", () => {
      engine.spawn(() => new Particle(), 3);
      engine.clear();

      expect(engine.addParticle(new Particle())).toBe(true);
      expect(engine.count).toBe(1);
    });
  });

  // count
  describe("count", () => {
    it("should return the current particle count", () => {
      engine.spawn(() => new Particle(), 4);

      expect(engine.count).toBe(4);
    });

    it("should reflect particles removed by cleanup", () => {
      engine.addParticle(new Particle({ life: 0 }));

      engine.removeDeadParticles();

      expect(engine.count).toBe(0);
    });

    it("should reflect particles removed by clear", () => {
      engine.spawn(() => new Particle(), 3);
      engine.clear();

      expect(engine.count).toBe(0);
    });
  });
});
