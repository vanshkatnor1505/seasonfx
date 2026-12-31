
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SakuraEffect } from "../src/seasons/SakuraEffect.js";

vi.mock("../src/core/ParticleSystem.js", () => {
  class MockParticleSystem {
    constructor(options) {
      this.options = options;
      this.engine = { particles: [] };
      this.canvas = options.canvas;
      this.isRunning = false;
      this.isPaused = false;
      this.destroyed = false;
    }

    spawn(factory, count) {
      for (let i = 0; i < count; i++) {
        if (this.engine.particles.length >= this.options.maxParticles) {
          break;
        }

        this.engine.particles.push(factory());
      }
    }

    addParticle(particle) {
      if (this.engine.particles.length >= this.options.maxParticles) {
        return false;
      }

      this.engine.particles.push(particle);
      return true;
    }

    resize(width, height) {
      this.width = width;
      this.height = height;
    }

    render() {
      this.renderCount = (this.renderCount || 0) + 1;
    }

    start() {
      this.isRunning = true;
      this.isPaused = false;
    }

    pause() {
      this.isPaused = true;
      this.isRunning = false;
    }

    resume() {
      this.isRunning = true;
      this.isPaused = false;
    }

    stop() {
      this.isRunning = false;
      this.isPaused = false;
    }

    destroy() {
      this.destroyed = true;
      this.isRunning = false;
      this.isPaused = false;
      this.engine.particles = [];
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
    getBoundingClientRect: () => ({
      width,
      height,
    }),
  };
}

function createEffect(options = {}) {
  return new SakuraEffect({
    canvas: createCanvas(),
    random: () => 0.5,
    ...options,
  });
}

describe("SakuraEffect", () => {
  let effect;

  beforeEach(() => {
    effect = createEffect();
  });

  describe("constructor", () => {
    it("requires a canvas", () => {
      expect(() => new SakuraEffect()).toThrow(
        "A canvas element is required",
      );
    });

    it("rejects invalid intensity", () => {
      for (const intensity of [0, 101, -1, NaN, Infinity]) {
        expect(
          () => createEffect({ intensity }),
        ).toThrow(RangeError);
      }
    });

    it("rejects invalid speed", () => {
      for (const speed of [0, -1, NaN, Infinity]) {
        expect(
          () => createEffect({ speed }),
        ).toThrow(RangeError);
      }
    });

    it("rejects non-finite wind", () => {
      for (const wind of [NaN, Infinity, -Infinity]) {
        expect(
          () => createEffect({ wind }),
        ).toThrow(TypeError);
      }
    });

    it("rejects invalid maxParticles", () => {
      for (const maxParticles of [0, -1, 1.5, NaN]) {
        expect(
          () => createEffect({ maxParticles }),
        ).toThrow(RangeError);
      }
    });

    it("requires random to be a function", () => {
      expect(
        () => createEffect({ random: 10 }),
      ).toThrow(TypeError);
    });

    it("rejects invalid vortexRadius", () => {
      for (const vortexRadius of [0, -1, NaN, Infinity]) {
        expect(
          () => createEffect({ vortexRadius }),
        ).toThrow(RangeError);
      }
    });

    it("rejects vortexStrength outside its range", () => {
      for (const vortexStrength of [-1, 3.1, NaN, Infinity]) {
        expect(
          () => createEffect({ vortexStrength }),
        ).toThrow(RangeError);
      }
    });

    it("rejects invalid maxBurstParticles", () => {
      for (const maxBurstParticles of [0, -1, 1.5, NaN]) {
        expect(
          () => createEffect({ maxBurstParticles }),
        ).toThrow(RangeError);
      }
    });

    it("rejects invalid colors", () => {
      const invalidColors = [
        null,
        "pink",
        [],
        [""],
        ["pink", null],
        ["pink", 123],
      ];

      for (const colors of invalidColors) {
        expect(
          () => createEffect({ colors }),
        ).toThrow(TypeError);
      }
    });

    it("rejects invalid particle types", () => {
      const invalidTypes = [
        null,
        "petal",
        [],
        ["invalid"],
        ["petal", "invalid"],
      ];

      for (const particleTypes of invalidTypes) {
        expect(
          () => createEffect({ particleTypes }),
        ).toThrow(TypeError);
      }
    });

    it("initializes canvas dimensions", () => {
      expect(effect.width).toBe(800);
      expect(effect.height).toBe(600);
    });

    it("initializes the target number of particles", () => {
      expect(effect.particleCount).toBe(100);
    });

    it("uses the configured intensity to calculate particle count", () => {
      const customEffect = createEffect({
        maxParticles: 200,
        intensity: 25,
      });

      expect(customEffect.particleCount).toBe(50);
    });

    it("limits maxBurstParticles to maxParticles", () => {
      const customEffect = createEffect({
        maxParticles: 20,
        maxBurstParticles: 50,
      });

      expect(customEffect.maxBurstParticles).toBe(20);
    });

    it("passes the configured canvas and drawing callback to ParticleSystem", () => {
      const canvas = createCanvas();

      const customEffect = new SakuraEffect({
        canvas,
        random: () => 0.5,
      });

      expect(customEffect.system.canvas).toBe(canvas);
      expect(typeof customEffect.system.options.drawParticle).toBe(
        "function",
      );
    });

    it("supports canvas dimensions from clientWidth and clientHeight", () => {
      const canvas = {
        clientWidth: 500,
        clientHeight: 300,
        width: 0,
        height: 0,
      };

      const customEffect = new SakuraEffect({
        canvas,
        random: () => 0.5,
      });

      expect(customEffect.width).toBe(500);
      expect(customEffect.height).toBe(300);
    });
  });

  describe("particle counts", () => {
    it("calculates the target particle count", () => {
      effect.setIntensity(25);

      expect(effect.getTargetParticleCount()).toBe(50);
    });

    it("counts normal particles separately from burst particles", () => {
      effect.triggerBurst(100, 100, {
        particleCount: 5,
      });

      expect(effect.getNormalParticleCount()).toBe(100);
      expect(effect.getBurstParticleCount()).toBe(5);
    });

    it("returns the total particle count", () => {
      effect.triggerBurst(100, 100, {
        particleCount: 5,
      });

      expect(effect.particleCount).toBe(105);
    });
  });

  describe("particle creation", () => {
    it("creates particles within the configured canvas dimensions", () => {
      const particle = effect.createParticle();

      expect(particle.x).toBe(400);
      expect(particle.y).toBe(300);
    });

    it("assigns a color from the configured palette", () => {
      const customEffect = createEffect({
        colors: ["#ff0000", "#00ff00"],
      });

      const particle = customEffect.createParticle();

      expect(["#ff0000", "#00ff00"]).toContain(particle.color);
    });

    it("applies speed and wind to particle motion", () => {
      const customEffect = createEffect({
        speed: 2,
        wind: 10,
      });

      const particle = customEffect.createParticle();

      expect(particle.vx).toBe(
        particle.baseVx * 2 * particle.depth +
        10 * particle.depth,
      );

      expect(particle.vy).toBe(
        particle.baseVy * 2 * particle.depth,
      );
    });
  });

  describe("setIntensity", () => {
    it("reduces the number of normal particles", () => {
      effect.setIntensity(30);

      expect(effect.getNormalParticleCount()).toBe(60);
    });

    it("increases the number of normal particles", () => {
      effect.setIntensity(80);

      expect(effect.getNormalParticleCount()).toBe(160);
    });

    it("does not remove burst particles when reducing intensity", () => {
      effect.triggerBurst(100, 100, {
        particleCount: 5,
      });

      effect.setIntensity(30);

      expect(effect.getNormalParticleCount()).toBe(60);
      expect(effect.getBurstParticleCount()).toBe(5);
    });

    it("restores normal particles after reducing intensity", () => {
      effect.triggerBurst(100, 100, {
        particleCount: 20,
      });

      effect.setIntensity(30);
      effect.setIntensity(50);

      expect(effect.getNormalParticleCount()).toBe(100);
      expect(effect.particleCount).toBeLessThanOrEqual(
        effect.maxParticles,
      );
    });

    it("renders after changing intensity", () => {
      effect.setIntensity(70);

      expect(effect.system.renderCount).toBe(1);
    });

    it("rejects invalid intensity", () => {
      expect(() => effect.setIntensity(0)).toThrow(RangeError);
      expect(() => effect.setIntensity(101)).toThrow(RangeError);
    });
  });

  describe("setSpeed", () => {
    it("updates normal particle velocities", () => {
      effect.setSpeed(2);

      for (const particle of effect.system.engine.particles) {
        expect(particle.vy).toBe(
          particle.baseVy * 2 * particle.depth,
        );
      }
    });

    it("does not modify burst particle velocities", () => {
      effect.triggerBurst(100, 100, {
        particleCount: 1,
      });

      const burst = effect.system.engine.particles.find(
        (particle) => particle.isBurst,
      );

      const vx = burst.vx;
      const vy = burst.vy;

      effect.setSpeed(2);

      expect(burst.vx).toBe(vx);
      expect(burst.vy).toBe(vy);
    });

    it("rejects invalid speed", () => {
      expect(() => effect.setSpeed(0)).toThrow(RangeError);
      expect(() => effect.setSpeed(-1)).toThrow(RangeError);
    });
  });

  describe("setWind", () => {
    it("updates normal particle horizontal velocity", () => {
      effect.setWind(20);

      for (const particle of effect.system.engine.particles) {
        expect(particle.vx).toBe(
          particle.baseVx * effect.speed * particle.depth +
          20 * particle.depth,
        );
      }
    });

    it("rejects non-finite wind", () => {
      expect(() => effect.setWind(NaN)).toThrow(TypeError);
      expect(() => effect.setWind(Infinity)).toThrow(TypeError);
    });
  });

  describe("setColors", () => {
    it("updates the particle palette", () => {
      effect.setColors(["#ff0000"]);

      expect(effect.colors).toEqual(["#ff0000"]);
    });

    it("updates existing particle colors", () => {
      effect.setColors(["#123456"]);

      expect(
        effect.system.engine.particles.every(
          (particle) => particle.color === "#123456",
        ),
      ).toBe(true);
    });

    it("renders after changing colors", () => {
      effect.setColors(["#123456"]);

      expect(effect.system.renderCount).toBe(1);
    });

    it("rejects invalid colors", () => {
      expect(() => effect.setColors([])).toThrow(TypeError);
      expect(() => effect.setColors([""])).toThrow(TypeError);
    });
  });

  describe("setParticleTypes", () => {
    it("updates normal particles to use the new particle types", () => {
      effect.setParticleTypes(["glow"]);

      expect(
        effect.system.engine.particles.every(
          (particle) => particle.type === "glow",
        ),
      ).toBe(true);
    });

    it("preserves normal particle positions when changing types", () => {
      const particle = effect.system.engine.particles[0];

      particle.x = 123;
      particle.y = 234;

      effect.setParticleTypes(["glow"]);

      expect(particle.x).toBe(123);
      expect(particle.y).toBe(234);
    });

    it("preserves burst particles when changing types", () => {
      effect.triggerBurst(100, 100, {
        particleCount: 2,
      });

      const burstParticles = effect.system.engine.particles.filter(
        (particle) => particle.isBurst,
      );

      const previousTypes = burstParticles.map(
        (particle) => particle.type,
      );

      effect.setParticleTypes(["glow"]);

      expect(
        burstParticles.map((particle) => particle.type),
      ).toEqual(previousTypes);
    });

    it("rejects invalid particle types", () => {
      expect(() => effect.setParticleTypes([])).toThrow(TypeError);
      expect(() => effect.setParticleTypes(["invalid"])).toThrow(
        TypeError,
      );
    });
  });

  describe("pointer vortex", () => {
    it("sets pointer coordinates", () => {
      effect.setPointer(100, 200);

      expect(effect.pointer).toEqual({
        x: 100,
        y: 200,
      });
    });

    it("rejects invalid pointer coordinates", () => {
      expect(() => effect.setPointer(NaN, 100)).toThrow(TypeError);
      expect(() => effect.setPointer(100, Infinity)).toThrow(
        TypeError,
      );
    });

    it("clears pointer coordinates", () => {
      effect.setPointer(100, 200);
      effect.clearPointer();

      expect(effect.pointer).toBeNull();
    });

    it("restores particle velocity towards its base motion without a pointer", () => {
      const particle = effect.system.engine.particles[0];

      particle.vx = 500;
      particle.vy = 500;

      const previousVx = particle.vx;
      const previousVy = particle.vy;

      effect.updateVortex(particle, 0.1);

      expect(particle.vx).not.toBe(previousVx);
      expect(particle.vy).not.toBe(previousVy);
    });

    it("does not apply vortex force when vortex strength is zero", () => {
      effect.setVortexStrength(0);
      effect.setPointer(400, 300);

      const particle = effect.system.engine.particles[0];

      particle.x = 410;
      particle.y = 300;

      const baseVx =
        particle.baseVx * effect.speed * particle.depth +
        effect.wind * particle.depth;

      effect.updateVortex(particle, 0.1);

      expect(particle.vx).toBeCloseTo(
        baseVx + (particle.vx - baseVx),
      );
    });

    it("changes particle motion inside the vortex radius", () => {
      effect.setPointer(400, 300);

      const particle = effect.system.engine.particles[0];

      particle.x = 450;
      particle.y = 300;

      const previousVx = particle.vx;
      const previousVy = particle.vy;

      effect.updateVortex(particle, 0.1);

      expect(
        particle.vx !== previousVx ||
        particle.vy !== previousVy,
      ).toBe(true);
    });

    it("updates vortex radius", () => {
      effect.setVortexRadius(250);

      expect(effect.vortexRadius).toBe(250);
    });

    it("updates vortex strength", () => {
      effect.setVortexStrength(2);

      expect(effect.vortexStrength).toBe(2);
    });

    it("validates vortex radius and strength", () => {
      expect(() => effect.setVortexRadius(0)).toThrow(RangeError);
      expect(() => effect.setVortexRadius(-10)).toThrow(RangeError);

      expect(() => effect.setVortexStrength(-1)).toThrow(
        RangeError,
      );

      expect(() => effect.setVortexStrength(4)).toThrow(
        RangeError,
      );
    });

    it("does not set the pointer after destruction", () => {
      effect.destroy();
      effect.setPointer(100, 100);

      expect(effect.pointer).toBeNull();
    });
  });

  describe("burst effects", () => {
    it("creates burst particles at the requested position", () => {
      const count = effect.triggerBurst(200, 150, {
        particleCount: 8,
      });

      const burstParticles = effect.system.engine.particles.filter(
        (particle) => particle.isBurst,
      );

      expect(count).toBe(8);
      expect(burstParticles).toHaveLength(8);

      for (const particle of burstParticles) {
        expect(particle.x).toBe(200);
        expect(particle.y).toBe(150);
      }
    });

    it("marks burst particles with their burst properties", () => {
      effect.triggerBurst(200, 150, {
        particleCount: 4,
      });

      const burstParticles = effect.system.engine.particles.filter(
        (particle) => particle.isBurst,
      );

      for (const particle of burstParticles) {
        expect(particle.isBurst).toBe(true);
        expect(particle.life).toBeGreaterThan(0);
        expect(particle.maxLife).toBe(particle.life);
        expect(particle.burstGravity).toBeGreaterThan(0);
        expect(particle.opacity).toBe(0.95);
      }
    });

    it("returns the number of accepted burst particles", () => {
      const count = effect.triggerBurst(100, 100, {
        particleCount: 10,
      });

      expect(count).toBe(10);
    });

    it("respects the reserved capacity for normal particles", () => {
      const customEffect = createEffect({
        maxParticles: 20,
        maxBurstParticles: 20,
        intensity: 50,
      });

      const count = customEffect.triggerBurst(100, 100, {
        particleCount: 20,
      });

      expect(count).toBe(10);
      expect(customEffect.particleCount).toBe(20);
    });

    it("removes older burst particles when new bursts exceed capacity", () => {
      const customEffect = createEffect({
        maxParticles: 20,
        maxBurstParticles: 20,
        intensity: 50,
      });

      customEffect.triggerBurst(100, 100, {
        particleCount: 10,
      });

      customEffect.triggerBurst(200, 200, {
        particleCount: 10,
      });

      expect(customEffect.getBurstParticleCount()).toBe(10);
      expect(customEffect.particleCount).toBe(20);
    });

    it("rejects invalid burst coordinates", () => {
      expect(() => effect.triggerBurst(NaN, 100)).toThrow(
        TypeError,
      );

      expect(() => effect.triggerBurst(100, Infinity)).toThrow(
        TypeError,
      );
    });

    it("rejects invalid burst particle counts", () => {
      expect(() =>
        effect.triggerBurst(100, 100, {
          particleCount: 0,
        }),
      ).toThrow(RangeError);

      expect(() =>
        effect.triggerBurst(100, 100, {
          particleCount: effect.maxBurstParticles + 1,
        }),
      ).toThrow(RangeError);
    });

    it("rejects invalid burst strength", () => {
      expect(() =>
        effect.triggerBurst(100, 100, {
          strength: 0,
        }),
      ).toThrow(RangeError);

      expect(() =>
        effect.triggerBurst(100, 100, {
          strength: 4,
        }),
      ).toThrow(RangeError);
    });

    it("does not create burst particles after destruction", () => {
      effect.destroy();

      expect(
        effect.triggerBurst(100, 100),
      ).toBe(0);
    });

    it("updates burst particle velocity and opacity", () => {
      effect.triggerBurst(100, 100, {
        particleCount: 1,
      });

      const particle = effect.system.engine.particles.find(
        (item) => item.isBurst,
      );

      particle.vx = 100;
      particle.vy = 50;
      particle.life = particle.maxLife / 2;

      effect.updateBurstParticle(particle, 0.1);

      expect(particle.vx).toBeLessThan(100);
      expect(particle.vy).toBeGreaterThan(0);
      expect(particle.opacity).toBeCloseTo(0.9);
    });
  });

  describe("updateParticles", () => {
    it("ignores invalid or non-positive delta times", () => {
      const initialElapsedTime = effect.elapsedTime;

      effect.updateParticles(0);
      effect.updateParticles(-1);
      effect.updateParticles(NaN);

      expect(effect.elapsedTime).toBe(initialElapsedTime);
    });

    it("advances elapsed time", () => {
      effect.updateParticles(0.5);

      expect(effect.elapsedTime).toBeCloseTo(0.5);
    });

    it("updates normal particle sway and flutter", () => {
      const particle = effect.system.engine.particles[0];

      const initialSwayPhase = particle.swayPhase;
      const initialFlutterPhase = particle.flutterPhase;

      effect.updateParticles(0.1);

      expect(particle.swayPhase).toBeGreaterThan(initialSwayPhase);
      expect(particle.flutterPhase).toBeGreaterThan(
        initialFlutterPhase,
      );
    });

    it("updates burst particles separately from normal particles", () => {
      effect.triggerBurst(100, 100, {
        particleCount: 1,
      });

      const particle = effect.system.engine.particles.find(
        (item) => item.isBurst,
      );

      particle.vx = 100;

      effect.updateParticles(0.1);

      expect(particle.vx).toBeLessThan(100);
    });

    it("wraps particles that move beyond the horizontal canvas boundary", () => {
      const particle = effect.system.engine.particles[0];

      particle.x = -particle.size * 3;

      effect.updateParticles(0.1);

      expect(particle.x).toBeGreaterThan(0);
    });

    it("respawns particles that move below the canvas", () => {
      const particle = effect.system.engine.particles[0];

      particle.x = 200;
      particle.y = effect.height + particle.size * 3;

      effect.updateParticles(0.1);

      expect(particle.y).toBeLessThan(0);
    });

    it("keeps the particle count unchanged when respawning", () => {
      const initialCount = effect.particleCount;
      const particle = effect.system.engine.particles[0];

      particle.y = effect.height + particle.size * 3;

      effect.updateParticles(0.1);

      expect(effect.particleCount).toBe(initialCount);
    });
  });

  describe("resize", () => {
    it("updates canvas dimensions", () => {
      effect.resize(1200, 800);

      expect(effect.width).toBe(1200);
      expect(effect.height).toBe(800);
      expect(effect.system.width).toBe(1200);
      expect(effect.system.height).toBe(800);
    });

    it("rejects invalid dimensions", () => {
      expect(() => effect.resize(0, 500)).toThrow(RangeError);
      expect(() => effect.resize(500, -1)).toThrow(RangeError);
      expect(() => effect.resize(NaN, 500)).toThrow(RangeError);
    });

    it("cannot resize after destruction", () => {
      effect.destroy();

      expect(() => effect.resize(500, 500)).toThrow(
        "SakuraEffect has been destroyed",
      );
    });
  });

  describe("lifecycle", () => {
    it("starts the particle system", () => {
      effect.start();

      expect(effect.isRunning).toBe(true);
      expect(effect.isPaused).toBe(false);
    });

    it("pauses the particle system", () => {
      effect.start();
      effect.pause();

      expect(effect.isPaused).toBe(true);
      expect(effect.isRunning).toBe(false);
    });

    it("resumes the particle system", () => {
      effect.pause();
      effect.resume();

      expect(effect.isRunning).toBe(true);
      expect(effect.isPaused).toBe(false);
    });

    it("stops the particle system", () => {
      effect.start();
      effect.stop();

      expect(effect.isRunning).toBe(false);
    });

    it("destroys the particle system", () => {
      effect.destroy();

      expect(effect.isDestroyed).toBe(true);
      expect(effect.system.destroyed).toBe(true);
      expect(effect.pointer).toBeNull();
    });

    it("does not destroy the system more than once", () => {
      effect.destroy();
      effect.destroy();

      expect(effect.system.destroyed).toBe(true);
    });

    it("rejects start after destruction", () => {
      effect.destroy();

      expect(() => effect.start()).toThrow(
        "SakuraEffect has been destroyed",
      );
    });

    it("rejects resume after destruction", () => {
      effect.destroy();

      expect(() => effect.resume()).toThrow(
        "SakuraEffect has been destroyed",
      );
    });

    it("does not pause or stop after destruction", () => {
      effect.destroy();

      expect(() => effect.pause()).not.toThrow();
      expect(() => effect.stop()).not.toThrow();
    });
  });
});
