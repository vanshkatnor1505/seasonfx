
import { afterEach, describe, expect, it, vi } from "vitest";

import { Particle } from "../src/core/Particle.js";
import { SpringEffect } from "../src/seasons/SpringEffect.js";

vi.mock("../src/core/ParticleSystem.js", () => {
  class MockParticleSystem {
    constructor(options) {
      this.options = options;
      this.engine = {
        particles: [],
      };

      this.canvas = options.canvas;
      this.maxParticles = options.maxParticles;

      this.width = 0;
      this.height = 0;
      this.isRunning = false;
      this.isPaused = false;
      this.isDestroyed = false;

      this.spawn = vi.fn((factory, count) => {
        for (let i = 0; i < count; i++) {
          if (this.engine.particles.length >= this.maxParticles) {
            break;
          }

          this.engine.particles.push(factory());
        }
      });

      this.resize = vi.fn((width, height) => {
        this.width = width;
        this.height = height;
      });

      this.render = vi.fn();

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
        this.isDestroyed = true;
        this.isRunning = false;
        this.isPaused = false;
      });
    }

    get particleCount() {
      return this.engine.particles.length;
    }
  }

  return { ParticleSystem: MockParticleSystem };
});

function createCanvas({
  width = 800,
  height = 600,
} = {}) {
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
  return new SpringEffect({
    canvas: createCanvas(),
    random: () => 0.5,
    ...options,
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SpringEffect", () => {
  describe("constructor validation", () => {
    it("requires a canvas element", () => {
      expect(() => new SpringEffect()).toThrow(TypeError);
      expect(() =>
        new SpringEffect({ canvas: null }),
      ).toThrow(TypeError);
    });

    it("rejects intensity below 1", () => {
      expect(() =>
        createEffect({ intensity: 0 }),
      ).toThrow(RangeError);
    });

    it("rejects intensity above 100", () => {
      expect(() =>
        createEffect({ intensity: 101 }),
      ).toThrow(RangeError);
    });

    it("rejects non-finite intensity", () => {
      for (const intensity of [NaN, Infinity, -Infinity]) {
        expect(() =>
          createEffect({ intensity }),
        ).toThrow(RangeError);
      }
    });

    it("rejects zero or negative speed", () => {
      for (const speed of [0, -1]) {
        expect(() =>
          createEffect({ speed }),
        ).toThrow(RangeError);
      }
    });

    it("rejects non-finite speed", () => {
      expect(() =>
        createEffect({ speed: NaN }),
      ).toThrow(RangeError);
    });

    it("rejects non-finite wind", () => {
      for (const wind of [NaN, Infinity, -Infinity]) {
        expect(() =>
          createEffect({ wind }),
        ).toThrow(RangeError);
      }
    });

    it("rejects invalid maxParticles values", () => {
      for (const maxParticles of [0, -1, 1.5, NaN, Infinity]) {
        expect(() =>
          createEffect({ maxParticles }),
        ).toThrow(RangeError);
      }
    });

    it("rejects a non-function random source", () => {
      expect(() =>
        createEffect({ random: 123 }),
      ).toThrow(TypeError);
    });

    it("rejects empty colors", () => {
      expect(() =>
        createEffect({ colors: [] }),
      ).toThrow(TypeError);
    });

    it("rejects invalid color entries", () => {
      for (const colors of [
        [""],
        ["#FFFFFF", 123],
        [null],
        ["   "],
      ]) {
        expect(() =>
          createEffect({ colors }),
        ).toThrow(TypeError);
      }
    });

    it("rejects empty particle types", () => {
      expect(() =>
        createEffect({ particleTypes: [] }),
      ).toThrow(TypeError);
    });

    it("rejects unsupported particle types", () => {
      expect(() =>
        createEffect({
          particleTypes: ["petal", "invalid"],
        }),
      ).toThrow(TypeError);
    });
  });

  describe("initialization", () => {
    it("initializes canvas dimensions from its bounding rectangle", () => {
      const canvas = createCanvas({
        width: 900,
        height: 500,
      });

      const effect = new SpringEffect({
        canvas,
        random: () => 0.5,
      });

      expect(effect.width).toBe(900);
      expect(effect.height).toBe(500);
      expect(effect.system.resize).toHaveBeenCalledWith(900, 500);
    });

    it("falls back to client dimensions when bounding rectangle is unavailable", () => {
      const canvas = {
        clientWidth: 640,
        clientHeight: 480,
        width: 100,
        height: 100,
      };

      const effect = new SpringEffect({
        canvas,
        random: () => 0.5,
      });

      expect(effect.width).toBe(640);
      expect(effect.height).toBe(480);
    });

    it("falls back to canvas dimensions when client dimensions are unavailable", () => {
      const canvas = {
        width: 320,
        height: 240,
      };

      const effect = new SpringEffect({
        canvas,
        random: () => 0.5,
      });

      expect(effect.width).toBe(320);
      expect(effect.height).toBe(240);
    });

    it("uses default intensity to populate half the maximum particles", () => {
      const effect = createEffect({
        maxParticles: 100,
      });

      expect(effect.particleCount).toBe(50);
    });

    it("respects maximum particle capacity", () => {
      const effect = createEffect({
        intensity: 100,
        maxParticles: 25,
      });

      expect(effect.particleCount).toBe(25);
    });

    it("rounds the initial particle count", () => {
      const effect = createEffect({
        intensity: 33,
        maxParticles: 10,
      });

      expect(effect.particleCount).toBe(3);
    });

    it("passes the configured pixel ratio to ParticleSystem", () => {
      const effect = createEffect({
        pixelRatio: 2,
      });

      expect(effect.system.options.pixelRatio).toBe(2);
    });

    it("uses the spring particle drawing function", () => {
      const effect = createEffect();

      expect(effect.system.options.drawParticle).toBeTypeOf("function");
    });

    it("stores copies of the provided color and particle type arrays", () => {
      const colors = ["#FF0000"];
      const particleTypes = ["petal"];

      const effect = createEffect({
        colors,
        particleTypes,
      });

      expect(effect.colors).toEqual(colors);
      expect(effect.colors).not.toBe(colors);

      expect(effect.particleTypes).toEqual(particleTypes);
      expect(effect.particleTypes).not.toBe(particleTypes);
    });
  });

  describe("particle creation", () => {
    it("creates Particle instances", () => {
      const effect = createEffect();

      const particle = effect.createParticle();

      expect(particle).toBeInstanceOf(Particle);
    });

    it("assigns configured colors to created particles", () => {
      const effect = createEffect({
        colors: ["#123456"],
      });

      const particle = effect.createParticle();

      expect(particle.color).toBe("#123456");
    });

    it("preserves base velocity values", () => {
      const effect = createEffect({
        speed: 2,
        wind: 3,
      });

      const particle = effect.createParticle();

      expect(particle.baseVx).toBe(particle.vx - 3);
      expect(particle.baseVy).toBe(particle.vy / 2);
    });

    it("initializes sway offset to zero", () => {
      const effect = createEffect();

      const particle = effect.createParticle();

      expect(particle.swayOffset).toBe(0);
    });

    it("applies configured speed and wind to particle motion", () => {
      const effect = createEffect({
        speed: 2,
        wind: 5,
      });

      const particle = effect.createParticle();

      expect(particle.vx).toBe(particle.baseVx * 2 + 5);
      expect(particle.vy).toBe(particle.baseVy * 2);
    });
  });

  describe("particle motion", () => {
    it("updates horizontal and vertical velocity", () => {
      const effect = createEffect({
        speed: 3,
        wind: 4,
      });

      const particle = {
        baseVx: 2,
        baseVy: 10,
        vx: 0,
        vy: 0,
      };

      effect.applyParticleMotion(particle);

      expect(particle.vx).toBe(10);
      expect(particle.vy).toBe(30);
    });

    it("updates particle phase during animation", () => {
      const effect = createEffect();

      const particle = {
        x: 100,
        y: 100,
        size: 5,
        phase: 0,
        drift: 1,
        swayOffset: 0,
      };

      effect.system.engine.particles.push(particle);

      effect.updateParticles(1);

      expect(particle.phase).toBe(2.5);
    });

    it("applies horizontal sway movement", () => {
      const effect = createEffect();

      const particle = {
        x: 100,
        y: 100,
        size: 5,
        phase: 0,
        drift: 1,
        swayOffset: 0,
      };

      effect.system.engine.particles.push(particle);

      effect.updateParticles(1);

      expect(particle.x).toBeCloseTo(8 * Math.sin(2.5) + 100);
      expect(particle.swayOffset).toBeCloseTo(8 * Math.sin(2.5));
    });

    it("wraps particles crossing the left boundary", () => {
      const effect = createEffect();

      const particle = {
        x: -11,
        y: 100,
        size: 10,
        phase: 0,
        drift: 1,
        swayOffset: 0,
      };

      effect.system.engine.particles.push(particle);

      effect.updateParticles(0);

      expect(particle.x).toBe(810);
    });

    it("wraps particles crossing the right boundary", () => {
      const effect = createEffect();

      const particle = {
        x: 811,
        y: 100,
        size: 10,
        phase: 0,
        drift: 1,
        swayOffset: 0,
      };

      effect.system.engine.particles.push(particle);

      effect.updateParticles(0);

      expect(particle.x).toBe(-10);
    });

    it("replaces particles that move below the canvas", () => {
      const effect = createEffect({
        random: () => 0.5,
      });

      const particle = {
        x: 100,
        y: 700,
        size: 10,
        phase: 0,
        drift: 1,
        swayOffset: 0,
        reset: vi.fn(),
      };

      effect.system.engine.particles.push(particle);

      effect.updateParticles(0);

      expect(particle.reset).toHaveBeenCalledTimes(1);

      const replacement = particle.reset.mock.calls[0][0];

      expect(replacement).toBeInstanceOf(Particle);
      expect(replacement.y).toBe(-replacement.size);
    });

    it("does not replace particles that remain inside the canvas", () => {
      const effect = createEffect();

      const particle = {
        x: 100,
        y: 500,
        size: 10,
        phase: 0,
        drift: 1,
        swayOffset: 0,
        reset: vi.fn(),
      };

      effect.system.engine.particles.push(particle);

      effect.updateParticles(0);

      expect(particle.reset).not.toHaveBeenCalled();
    });
  });

  describe("setIntensity", () => {
    it("increases particle count when intensity increases", () => {
      const effect = createEffect({
        intensity: 25,
        maxParticles: 100,
      });

      effect.setIntensity(50);

      expect(effect.particleCount).toBe(50);
    });

    it("decreases particle count when intensity decreases", () => {
      const effect = createEffect({
        intensity: 80,
        maxParticles: 100,
      });

      effect.setIntensity(30);

      expect(effect.particleCount).toBe(30);
    });

    it("does not exceed maximum particle capacity", () => {
      const effect = createEffect({
        intensity: 100,
        maxParticles: 20,
      });

      effect.setIntensity(100);

      expect(effect.particleCount).toBe(20);
    });

    it("renders after intensity changes", () => {
      const effect = createEffect();

      effect.setIntensity(75);

      expect(effect.system.render).toHaveBeenCalledTimes(1);
    });

    it("rejects invalid intensity values", () => {
      const effect = createEffect();

      for (const intensity of [0, 101, NaN, Infinity]) {
        expect(() =>
          effect.setIntensity(intensity),
        ).toThrow(RangeError);
      }
    });
  });

  describe("setSpeed", () => {
    it("updates speed and reapplies particle motion", () => {
      const effect = createEffect({
        speed: 1,
      });

      const particle = {
        baseVx: 4,
        baseVy: 10,
        vx: 4,
        vy: 10,
      };

      effect.system.engine.particles.push(particle);

      effect.setSpeed(2);

      expect(effect.speed).toBe(2);
      expect(particle.vx).toBe(8);
      expect(particle.vy).toBe(20);
    });

    it("rejects invalid speed", () => {
      const effect = createEffect();

      for (const speed of [0, -1, NaN, Infinity]) {
        expect(() =>
          effect.setSpeed(speed),
        ).toThrow(RangeError);
      }
    });
  });

  describe("setWind", () => {
    it("updates wind and reapplies horizontal motion", () => {
      const effect = createEffect();

      const particle = {
        baseVx: 4,
        baseVy: 10,
        vx: 4,
        vy: 10,
      };

      effect.system.engine.particles.push(particle);

      effect.setWind(8);

      expect(effect.wind).toBe(8);
      expect(particle.vx).toBe(12);
      expect(particle.vy).toBe(10);
    });

    it("rejects non-finite wind", () => {
      const effect = createEffect();

      for (const wind of [NaN, Infinity, -Infinity]) {
        expect(() =>
          effect.setWind(wind),
        ).toThrow(RangeError);
      }
    });
  });

  describe("setColors", () => {
    it("replaces the available color palette", () => {
      const effect = createEffect({
        colors: ["#111111"],
      });

      effect.setColors(["#222222"]);

      expect(effect.colors).toEqual(["#222222"]);
    });

    it("updates existing particle colors", () => {
      const effect = createEffect({
        colors: ["#111111"],
        maxParticles: 5,
      });

      effect.setColors(["#ABCDEF"]);

      for (const particle of effect.system.engine.particles) {
        expect(particle.color).toBe("#ABCDEF");
      }
    });

    it("renders after changing colors", () => {
      const effect = createEffect();

      effect.setColors(["#ABCDEF"]);

      expect(effect.system.render).toHaveBeenCalledTimes(1);
    });

    it("rejects invalid color palettes", () => {
      const effect = createEffect();

      for (const colors of [[], [" "], [null]]) {
        expect(() =>
          effect.setColors(colors),
        ).toThrow(TypeError);
      }
    });
  });

  describe("setParticleTypes", () => {
    it("replaces the available particle types", () => {
      const effect = createEffect();

      effect.setParticleTypes(["blossom"]);

      expect(effect.particleTypes).toEqual(["blossom"]);
    });

    it("updates existing particles to blossom type", () => {
      const effect = createEffect({
        particleTypes: ["petal"],
        maxParticles: 5,
      });

      effect.setParticleTypes(["blossom"]);

      for (const particle of effect.system.engine.particles) {
        expect(particle.particleType).toBe("blossom");
        expect(particle.size).toBeCloseTo(particle.baseSize * 0.65);
      }
    });

    it("restores base size when switching back to petals", () => {
      const effect = createEffect({
        particleTypes: ["blossom"],
        maxParticles: 5,
      });

      effect.setParticleTypes(["petal"]);

      for (const particle of effect.system.engine.particles) {
        expect(particle.size).toBe(particle.baseSize);
      }
    });

    it("renders after changing particle types", () => {
      const effect = createEffect();

      effect.setParticleTypes(["blossom"]);

      expect(effect.system.render).toHaveBeenCalledTimes(1);
    });

    it("rejects invalid particle type arrays", () => {
      const effect = createEffect();

      for (const particleTypes of [[], ["unknown"], "petal"]) {
        expect(() =>
          effect.setParticleTypes(particleTypes),
        ).toThrow(TypeError);
      }
    });
  });

  describe("resize", () => {
    it("updates effect dimensions", () => {
      const effect = createEffect();

      effect.resize(1200, 700);

      expect(effect.width).toBe(1200);
      expect(effect.height).toBe(700);
    });

    it("resizes the underlying particle system", () => {
      const effect = createEffect();

      effect.resize(1200, 700);

      expect(effect.system.resize).toHaveBeenLastCalledWith(1200, 700);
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
        expect(() =>
          effect.resize(width, height),
        ).toThrow(RangeError);
      }
    });
  });

  describe("lifecycle", () => {
    it("starts the particle system", () => {
      const effect = createEffect();

      effect.start();

      expect(effect.system.start).toHaveBeenCalledTimes(1);
      expect(effect.isRunning).toBe(true);
    });

    it("pauses the particle system", () => {
      const effect = createEffect();

      effect.pause();

      expect(effect.system.pause).toHaveBeenCalledTimes(1);
    });

    it("resumes the particle system", () => {
      const effect = createEffect();

      effect.resume();

      expect(effect.system.resume).toHaveBeenCalledTimes(1);
    });

    it("stops the particle system", () => {
      const effect = createEffect();

      effect.start();
      effect.stop();

      expect(effect.system.stop).toHaveBeenCalledTimes(1);
      expect(effect.isRunning).toBe(false);
    });

    it("destroys the particle system", () => {
      const effect = createEffect();

      effect.destroy();

      expect(effect.system.destroy).toHaveBeenCalledTimes(1);
      expect(effect.isDestroyed).toBe(true);
    });

    it("does not destroy the system more than once", () => {
      const effect = createEffect();

      effect.destroy();
      effect.destroy();

      expect(effect.system.destroy).toHaveBeenCalledTimes(1);
    });

    it("does not pause after destruction", () => {
      const effect = createEffect();

      effect.destroy();
      effect.pause();

      expect(effect.system.pause).not.toHaveBeenCalled();
    });

    it("does not stop after destruction", () => {
      const effect = createEffect();

      effect.destroy();
      effect.stop();

      expect(effect.system.stop).not.toHaveBeenCalled();
    });

    it("rejects start after destruction", () => {
      const effect = createEffect();

      effect.destroy();

      expect(() => effect.start()).toThrow(
        "SpringEffect has been destroyed",
      );
    });

    it("rejects resume after destruction", () => {
      const effect = createEffect();

      effect.destroy();

      expect(() => effect.resume()).toThrow(
        "SpringEffect has been destroyed",
      );
    });

    it("rejects resize after destruction", () => {
      const effect = createEffect();

      effect.destroy();

      expect(() =>
        effect.resize(100, 100),
      ).toThrow("SpringEffect has been destroyed");
    });
  });

  describe("state getters", () => {
    it("exposes particle count", () => {
      const effect = createEffect({
        maxParticles: 20,
        intensity: 50,
      });

      expect(effect.particleCount).toBe(10);
    });

    it("exposes running state", () => {
      const effect = createEffect();

      effect.start();

      expect(effect.isRunning).toBe(true);
    });

    it("exposes paused state", () => {
      const effect = createEffect();

      effect.pause();

      expect(effect.isPaused).toBe(true);
    });
  });
});
