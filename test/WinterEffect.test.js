
import { describe, it, expect, vi, beforeEach } from "vitest";

import { WinterEffect } from "../src/seasons/WinterEffect.js";
import { snowRegistry } from "../src/seasons/SnowRegistry.js";

vi.mock("../src/core/ParticleSystem.js", () => {
  class MockParticleSystem {
    constructor(options) {
      this.options = options;
      this.engine = { particles: [] };
      this.isRunning = false;
      this.isPaused = false;
      this.destroyed = false;
      this.spawn = vi.fn((factory, count) => {
        for (let i = 0; i < count; i++) {
          this.engine.particles.push(factory());
        }
      });
      this.render = vi.fn();
      this.resize = vi.fn();
      this.start = vi.fn(() => {
        this.isRunning = true;
        this.isPaused = false;
      });
      this.pause = vi.fn(() => {
        this.isPaused = true;
      });
      this.resume = vi.fn(() => {
        this.isPaused = false;
        this.isRunning = true;
      });
      this.stop = vi.fn(() => {
        this.isRunning = false;
        this.isPaused = false;
      });
      this.destroy = vi.fn(() => {
        this.destroyed = true;
        this.engine.particles = [];
      });
    }

    get particleCount() {
      return this.engine.particles.length;
    }
  }

  return { ParticleSystem: MockParticleSystem };
});

function createCanvas(width = 800, height = 600) {
  return {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    getBoundingClientRect: vi.fn(() => ({
      width,
      height,
    })),
  };
}

function createEffect(options = {}) {
  return new WinterEffect({
    canvas: createCanvas(),
    random: () => 0.5,
    ...options,
  });
}

describe("WinterEffect", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("constructor", () => {
    it("requires a canvas", () => {
      expect(() => new WinterEffect()).toThrow(
        "A canvas element is required",
      );
    });

    it("validates intensity", () => {
      for (const intensity of [0, 101, -1, NaN, Infinity]) {
        expect(
          () => createEffect({ intensity }),
        ).toThrow(RangeError);
      }
    });

    it("validates speed", () => {
      for (const speed of [0, -1, NaN, Infinity]) {
        expect(
          () => createEffect({ speed }),
        ).toThrow(RangeError);
      }
    });

    it("validates wind", () => {
      for (const wind of [NaN, Infinity, -Infinity]) {
        expect(
          () => createEffect({ wind }),
        ).toThrow(RangeError);
      }
    });

    it("validates random", () => {
      expect(
        () => createEffect({ random: 42 }),
      ).toThrow("random must be a function");
    });

    it("validates color", () => {
      for (const color of ["", "   ", null, 42]) {
        expect(
          () => createEffect({ color }),
        ).toThrow("color must be a non-empty string");
      }
    });

    it("validates particle types", () => {
      for (const particleTypes of [[], ["invalid"], null]) {
        expect(
          () => createEffect({ particleTypes }),
        ).toThrow(TypeError);
      }
    });

    it("validates custom colors", () => {
      for (const colors of [[], ["red", ""], [null], "red"]) {
        expect(
          () => createEffect({ colors }),
        ).toThrow(TypeError);
      }
    });

    it("uses default configuration", () => {
      const effect = createEffect();

      expect(effect.intensity).toBe(50);
      expect(effect.speed).toBe(1);
      expect(effect.wind).toBe(0);
      expect(effect.maxParticles).toBe(200);
      expect(effect.color).toBe("#FFFFFF");
      expect(effect.hasCustomColors).toBe(false);
      expect(effect.colors).toEqual(["#FFFFFF"]);
      expect(effect.particleTypes).toEqual([
        "classic",
        "dendritic",
        "stellar",
        "soft",
      ]);
    });

    it("initializes canvas dimensions and resizes the system", () => {
      const canvas = createCanvas(640, 480);
      const effect = new WinterEffect({ canvas });

      expect(effect.width).toBe(640);
      expect(effect.height).toBe(480);
      expect(effect.system.resize).toHaveBeenCalledWith(640, 480);
    });

    it("populates particles based on intensity", () => {
      const effect = createEffect({
        intensity: 50,
        maxParticles: 100,
      });

      expect(effect.particleCount).toBe(50);
    });

    it("caps initial particle count at maxParticles", () => {
      const effect = createEffect({
        intensity: 100,
        maxParticles: 30,
      });

      expect(effect.particleCount).toBe(30);
    });

    it("rounds the initial particle count", () => {
      const effect = createEffect({
        intensity: 33,
        maxParticles: 10,
      });

      expect(effect.particleCount).toBe(3);
    });
  });

  describe("canvas sizing", () => {
    it("prefers bounding rectangle dimensions", () => {
      const canvas = {
        width: 100,
        height: 100,
        clientWidth: 200,
        clientHeight: 200,
        getBoundingClientRect: () => ({
          width: 500,
          height: 400,
        }),
      };

      const effect = new WinterEffect({ canvas });

      expect(effect.width).toBe(500);
      expect(effect.height).toBe(400);
    });

    it("falls back to client dimensions", () => {
      const canvas = {
        width: 100,
        height: 100,
        clientWidth: 300,
        clientHeight: 250,
        getBoundingClientRect: () => ({
          width: 0,
          height: 0,
        }),
      };

      const effect = new WinterEffect({ canvas });

      expect(effect.width).toBe(300);
      expect(effect.height).toBe(250);
    });

    it("falls back to canvas dimensions", () => {
      const canvas = {
        width: 400,
        height: 300,
        getBoundingClientRect: () => ({
          width: 0,
          height: 0,
        }),
      };

      const effect = new WinterEffect({ canvas });

      expect(effect.width).toBe(400);
      expect(effect.height).toBe(300);
    });
  });

  describe("particle creation", () => {
    it("creates particles with winter types", () => {
      const effect = createEffect({
        particleTypes: ["soft"],
      });

      const particle = effect.createParticle();

      expect(particle.type).toBe("soft");
      expect(particle.color).toBe("#FFFFFF");
    });

    it("selects colors from custom colors", () => {
      const effect = createEffect({
        colors: ["#FF0000", "#00FF00"],
      });

      const particle = effect.createParticle();

      expect(particle.color).toBe("#00FF00");
    });

    it("applies custom colors to spawned particles", () => {
      const effect = createEffect({
        colors: ["#FF0000", "#00FF00"],
        maxParticles: 4,
      });

      expect(
        effect.system.engine.particles.every((particle) =>
          ["#FF0000", "#00FF00"].includes(particle.color),
        ),
      ).toBe(true);
    });

    it("returns a random color from the configured palette", () => {
      const effect = createEffect({
        colors: ["red", "blue"],
      });

      expect(effect.getRandomColor()).toBe("blue");
    });
  });

  describe("particle motion", () => {
    it("applies speed and wind to horizontal velocity", () => {
      const effect = createEffect({
        speed: 2,
        wind: 5,
      });

      const particle = {
        baseVx: 10,
        baseVy: 20,
      };

      effect.applyParticleMotion(particle);

      expect(particle.vx).toBe(25);
      expect(particle.vy).toBe(40);
    });

    it("updates existing particle velocities when speed changes", () => {
      const effect = createEffect({
        speed: 1,
        wind: 2,
      });

      const particle = effect.system.engine.particles[0];
      particle.baseVx = 10;
      particle.baseVy = 20;

      effect.setSpeed(3);

      expect(particle.vx).toBe(32);
      expect(particle.vy).toBe(60);
    });

    it("updates existing particle velocities when wind changes", () => {
      const effect = createEffect();

      const particle = effect.system.engine.particles[0];
      particle.baseVx = 10;
      particle.baseVy = 20;

      effect.setWind(-5);

      expect(particle.vx).toBe(5);
      expect(particle.vy).toBe(20);
    });

    it("validates speed changes", () => {
      const effect = createEffect();

      for (const speed of [0, -1, NaN, Infinity]) {
        expect(() => effect.setSpeed(speed)).toThrow(RangeError);
      }
    });

    it("validates wind changes", () => {
      const effect = createEffect();

      expect(() => effect.setWind(NaN)).toThrow(TypeError);
      expect(() => effect.setWind(Infinity)).toThrow(TypeError);
    });
  });

  describe("intensity", () => {
    it("increases particle count", () => {
      const effect = createEffect({
        intensity: 25,
        maxParticles: 100,
      });

      effect.setIntensity(75);

      expect(effect.particleCount).toBe(75);
    });

    it("decreases particle count", () => {
      const effect = createEffect({
        intensity: 100,
        maxParticles: 100,
      });

      effect.setIntensity(30);

      expect(effect.particleCount).toBe(30);
    });

    it("does not change particle count when target is unchanged", () => {
      const effect = createEffect({
        intensity: 50,
        maxParticles: 100,
      });

      effect.setIntensity(50);

      expect(effect.particleCount).toBe(50);
    });

    it("renders after intensity changes", () => {
      const effect = createEffect();

      effect.setIntensity(70);

      expect(effect.system.render).toHaveBeenCalled();
    });

    it("validates intensity changes", () => {
      const effect = createEffect();

      for (const intensity of [0, 101, NaN, Infinity]) {
        expect(
          () => effect.setIntensity(intensity),
        ).toThrow(RangeError);
      }
    });
  });

  describe("colors", () => {
    it("updates the default color and existing particles", () => {
      const effect = createEffect();
      const particles = effect.system.engine.particles;

      effect.setColor("#FF0000");

      expect(effect.color).toBe("#FF0000");
      expect(effect.colors).toEqual(["#FF0000"]);

      expect(
        particles.every((particle) => particle.color === "#FF0000"),
      ).toBe(true);

      expect(effect.system.render).toHaveBeenCalled();
    });

    it("does not replace a custom palette when setColor is called", () => {
      const effect = createEffect({
        colors: ["red", "blue"],
      });

      const previousColors = [...effect.colors];

      effect.setColor("green");

      expect(effect.color).toBe("green");
      expect(effect.colors).toEqual(previousColors);
    });

    it("validates setColor input", () => {
      const effect = createEffect();

      for (const color of ["", "   ", null, 42]) {
        expect(() => effect.setColor(color)).toThrow(TypeError);
      }
    });

    it("replaces custom colors using setColors", () => {
      const effect = createEffect({
        colors: ["red", "blue"],
      });

      effect.setColors(["green", "yellow"]);

      expect(effect.colors).toEqual(["green", "yellow"]);
      expect(effect.hasCustomColors).toBe(true);
    });

    it("updates existing particles with selected palette colors", () => {
      const effect = createEffect();

      effect.setColors(["red", "blue"]);

      expect(
        effect.system.engine.particles.every((particle) =>
          ["red", "blue"].includes(particle.color),
        ),
      ).toBe(true);
    });

    it("validates setColors input", () => {
      const effect = createEffect();

      expect(() => effect.setColors([])).toThrow(TypeError);
      expect(() => effect.setColors(["red", ""])).toThrow(TypeError);
    });

    it("restores the base color when custom colors are cleared", () => {
      const effect = createEffect({
        color: "white",
        colors: ["red", "blue"],
      });

      effect.clearColors();

      expect(effect.hasCustomColors).toBe(false);
      expect(effect.colors).toEqual(["white"]);

      expect(
        effect.system.engine.particles.every(
          (particle) => particle.color === "white",
        ),
      ).toBe(true);
    });
  });

  describe("particle types", () => {
    it("replaces particles with the selected types", () => {
      const effect = createEffect({
        particleTypes: ["classic"],
      });

      effect.setParticleTypes(["soft"]);

      expect(
        effect.system.engine.particles.every(
          (particle) => particle.type === "soft",
        ),
      ).toBe(true);
    });

    it("preserves particle positions when replacing types", () => {
      const effect = createEffect({
        particleTypes: ["classic"],
      });

      const particle = effect.system.engine.particles[0];
      particle.x = 123;
      particle.y = 234;

      effect.setParticleTypes(["soft"]);

      expect(particle.x).toBe(123);
      expect(particle.y).toBe(234);
      expect(particle.type).toBe("soft");
    });

    it("validates particle types when updating", () => {
      const effect = createEffect();

      expect(() => effect.setParticleTypes([])).toThrow(TypeError);
      expect(() => effect.setParticleTypes(["invalid"])).toThrow(
        TypeError,
      );
    });

    it("renders after changing particle types", () => {
      const effect = createEffect();

      effect.setParticleTypes(["stellar"]);

      expect(effect.system.render).toHaveBeenCalled();
    });
  });

  describe("particle updates", () => {
    it("resets particles that leave the bottom of the canvas", () => {
      const effect = createEffect();

      const particle = effect.system.engine.particles[0];
      particle.y = effect.height + particle.size + 1;

      effect.updateParticles(0);

      expect(particle.y).toBe(-particle.size);
    });

    it("wraps particles that leave the left edge", () => {
      const effect = createEffect();

      const particle = effect.system.engine.particles[0];
      particle.x = -particle.size - 1;

      effect.updateParticles(0);

      expect(particle.x).toBe(effect.width + particle.size);
    });

    it("wraps particles that leave the right edge", () => {
      const effect = createEffect();

      const particle = effect.system.engine.particles[0];
      particle.x = effect.width + particle.size + 1;

      effect.updateParticles(0);

      expect(particle.x).toBe(-particle.size);
    });

    it("checks collisions for particles inside canvas bounds", () => {
      const collisionSpy = vi.spyOn(
        snowRegistry,
        "handleParticleCollision",
      );

      const effect = createEffect();

      const particle = effect.system.engine.particles[0];
      particle.x = 100;
      particle.y = 100;
      particle.vx = 10;
      particle.vy = 20;

      effect.updateParticles(0.1);

      expect(collisionSpy).toHaveBeenCalledWith(
        particle,
        99,
        98,
      );
    });

    it("does not check collisions when delta time is zero", () => {
      const collisionSpy = vi.spyOn(
        snowRegistry,
        "handleParticleCollision",
      );

      const effect = createEffect();

      effect.updateParticles(0);

      expect(collisionSpy).not.toHaveBeenCalled();
    });

    it("updates snow melting when delta time is positive", () => {
      const meltingSpy = vi.spyOn(
        snowRegistry,
        "updateMelting",
      );

      const effect = createEffect();

      effect.updateParticles(0.1);

      expect(meltingSpy).toHaveBeenCalledWith(0.1);
    });

    it("does not update melting when delta time is zero", () => {
      const meltingSpy = vi.spyOn(
        snowRegistry,
        "updateMelting",
      );

      const effect = createEffect();

      effect.updateParticles(0);

      expect(meltingSpy).not.toHaveBeenCalled();
    });
  });

  describe("resize", () => {
    it("updates dimensions and resizes the particle system", () => {
      const effect = createEffect();

      effect.resize(1200, 700);

      expect(effect.width).toBe(1200);
      expect(effect.height).toBe(700);
      expect(effect.system.resize).toHaveBeenCalledWith(1200, 700);
    });

    it("rejects invalid dimensions", () => {
      const effect = createEffect();

      for (const [width, height] of [
        [0, 100],
        [100, 0],
        [-1, 100],
        [100, -1],
        [NaN, 100],
        [100, Infinity],
      ]) {
        expect(() => effect.resize(width, height)).toThrow(RangeError);
      }
    });
  });

  describe("lifecycle", () => {
    it("starts the particle system", () => {
      const effect = createEffect();

      effect.start();

      expect(effect.system.start).toHaveBeenCalled();
      expect(effect.isRunning).toBe(true);
    });

    it("pauses the particle system", () => {
      const effect = createEffect();

      effect.pause();

      expect(effect.system.pause).toHaveBeenCalled();
      expect(effect.isPaused).toBe(true);
    });

    it("resumes the particle system", () => {
      const effect = createEffect();

      effect.resume();

      expect(effect.system.resume).toHaveBeenCalled();
      expect(effect.isRunning).toBe(true);
      expect(effect.isPaused).toBe(false);
    });

    it("stops the particle system", () => {
      const effect = createEffect();

      effect.start();
      effect.stop();

      expect(effect.system.stop).toHaveBeenCalled();
      expect(effect.isRunning).toBe(false);
    });

    it("destroys the particle system", () => {
      const effect = createEffect();
      const system = effect.system;

      effect.destroy();

      expect(system.destroy).toHaveBeenCalled();
      expect(effect.isDestroyed).toBe(true);
      expect(effect.particleCount).toBe(0);
    });

    it("makes destroy idempotent", () => {
      const effect = createEffect();
      const system = effect.system;

      effect.destroy();
      effect.destroy();

      expect(system.destroy).toHaveBeenCalledTimes(1);
    });

    it("rejects resize after destruction", () => {
      const effect = createEffect();

      effect.destroy();

      expect(() => effect.resize(100, 100)).toThrow(
        "WinterEffect has been destroyed",
      );
    });

    it("rejects start after destruction", () => {
      const effect = createEffect();

      effect.destroy();

      expect(() => effect.start()).toThrow(
        "WinterEffect has been destroyed",
      );
    });

    it("rejects resume after destruction", () => {
      const effect = createEffect();

      effect.destroy();

      expect(() => effect.resume()).toThrow(
        "WinterEffect has been destroyed",
      );
    });

    it("does not pause or stop the system after destruction", () => {
      const effect = createEffect();
      const system = effect.system;

      effect.destroy();

      effect.pause();
      effect.stop();

      expect(system.pause).not.toHaveBeenCalled();
      expect(system.stop).not.toHaveBeenCalled();
    });
  });

  describe("getters", () => {
    it("exposes particle count", () => {
      const effect = createEffect({
        intensity: 25,
        maxParticles: 100,
      });

      expect(effect.particleCount).toBe(25);
    });

    it("exposes running and paused state", () => {
      const effect = createEffect();

      expect(effect.isRunning).toBe(false);
      expect(effect.isPaused).toBe(false);

      effect.start();

      expect(effect.isRunning).toBe(true);

      effect.pause();

      expect(effect.isPaused).toBe(true);
    });
  });
});
