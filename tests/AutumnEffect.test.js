
import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

const { systems } = vi.hoisted(() => ({
  systems: []
}));

vi.mock("../src/core/ParticleSystem.js", () => ({
  ParticleSystem: class {
    constructor(options) {
      this.options = options;
      this.engine = {
        particles: []
      };

      this.width = 0;
      this.height = 0;
      this.isRunning = false;
      this.isPaused = false;
      this.destroyed = false;
      this.renderCalls = 0;

      systems.push(this);
    }

    spawn(factory, count) {
      for (let i = 0; i < count; i++) {
        this.engine.particles.push(factory());
      }
    }

    resize(width, height) {
      this.width = width;
      this.height = height;
    }

    render() {
      this.renderCalls += 1;
    }

    start() {
      this.isRunning = true;
      this.isPaused = false;
    }

    pause() {
      this.isPaused = true;
    }

    resume() {
      this.isPaused = false;
      this.isRunning = true;
    }

    stop() {
      this.isRunning = false;
      this.isPaused = false;
    }

    destroy() {
      this.destroyed = true;
      this.engine.particles = [];
      this.isRunning = false;
    }

    get particleCount() {
      return this.engine.particles.length;
    }
  }
}));

import { AutumnEffect } from "../src/seasons/AutumnEffect.js";
import { AUTUMN_LEAF_TYPES } from "../src/seasons/autumn.js";

function createCanvas() {
  return {
    width: 800,
    height: 600,

    clientWidth: 800,
    clientHeight: 600,

    getBoundingClientRect: () => ({
      width: 800,
      height: 600
    })
  };
}

describe("AutumnEffect", () => {
  let effect;
  let canvas;

  beforeEach(() => {
    systems.length = 0;
    canvas = createCanvas();

    effect = new AutumnEffect({
      canvas,
      random: () => 0.5
    });
  });

  describe("constructor", () => {
    it("should create a ParticleSystem", () => {
      expect(systems).toHaveLength(1);
    });

    it("should initialize canvas dimensions", () => {
      expect(effect.width).toBe(800);
      expect(effect.height).toBe(600);
    });

    it("should populate particles according to intensity", () => {
      expect(effect.particleCount).toBe(100);
    });

    it("should respect custom intensity and maximum particles", () => {
      const customEffect = new AutumnEffect({
        canvas,
        intensity: 25,
        maxParticles: 100,
        random: () => 0.5
      });

      expect(customEffect.particleCount).toBe(25);
    });

    it("should support all leaf types by default", () => {
      expect(effect.leafTypes).toEqual(AUTUMN_LEAF_TYPES);

      expect(
        systems[0].engine.particles.every(
          (particle) => AUTUMN_LEAF_TYPES.includes(particle.leafType)
        )
      ).toBe(true);
    });

    it("should accept custom leaf types", () => {
      new AutumnEffect({
        canvas,
        leafTypes: ["maple", "oak"],
        random: () => 0.5
      });

      expect(systems[1].engine.particles.every(
        (particle) => ["maple", "oak"].includes(particle.leafType)
      )).toBe(true);
    });

    it("should support a single leaf type", () => {
      new AutumnEffect({
        canvas,
        leafTypes: ["maple"],
        random: () => 0.5
      });

      expect(
        systems[1].engine.particles.every(
          (particle) => particle.leafType === "maple"
        )
      ).toBe(true);
    });

    it("should reject an empty leaf type array", () => {
      expect(() => {
        new AutumnEffect({
          canvas,
          leafTypes: []
        });
      }).toThrow("leafTypes must contain valid types");
    });

    it("should reject unsupported leaf types", () => {
      expect(() => {
        new AutumnEffect({
          canvas,
          leafTypes: ["maple", "banana"]
        });
      }).toThrow("leafTypes must contain valid types");
    });

    it("should reject invalid intensity", () => {
      expect(() => {
        new AutumnEffect({
          canvas,
          intensity: 101
        });
      }).toThrow("intensity must be between 1 and 100");
    });

    it("should reject invalid speed", () => {
      expect(() => {
        new AutumnEffect({
          canvas,
          speed: 0
        });
      }).toThrow("speed must be positive");
    });

    it("should reject invalid wind", () => {
      expect(() => {
        new AutumnEffect({
          canvas,
          wind: Infinity
        });
      }).toThrow("wind must be a finite number");
    });

    it("should reject invalid random values", () => {
      expect(() => {
        new AutumnEffect({
          canvas,
          random: 123
        });
      }).toThrow("random must be a function");
    });

    it("should reject an empty color palette", () => {
      expect(() => {
        new AutumnEffect({
          canvas,
          colors: []
        });
      }).toThrow("colors must be a non-empty array of valid strings");
    });
  });

  describe("particle controls", () => {
    it("should update particle count when intensity changes", () => {
      effect.setIntensity(20);

      expect(effect.particleCount).toBe(40);
    });

    it("should increase particle count when intensity increases", () => {
      effect.setIntensity(80);

      expect(effect.particleCount).toBe(160);
    });

    it("should update particle speed", () => {
      const particle = systems[0].engine.particles[0];
      const originalVelocity = particle.baseVy;

      effect.setSpeed(2);

      expect(particle.vy).toBe(originalVelocity * 2);
    });

    it("should update particle wind", () => {
      const particle = systems[0].engine.particles[0];

      effect.setWind(10);

      expect(particle.vx).toBe(
        particle.baseVx * effect.speed + 10
      );
    });

    it("should update particle colors", () => {
      effect.setColors(["#000000"]);

      expect(
        systems[0].engine.particles.every(
          (particle) => particle.color === "#000000"
        )
      ).toBe(true);
    });

    it("should reject invalid color palettes", () => {
      expect(() => {
        effect.setColors([]);
      }).toThrow(
        "colors must be a non-empty array of valid strings"
      );
    });

    it("should update existing particles when leaf types change", () => {
      effect.setLeafTypes(["maple"]);

      expect(effect.leafTypes).toEqual(["maple"]);

      expect(
        systems[0].engine.particles.every(
          (particle) => particle.leafType === "maple"
        )
      ).toBe(true);
    });

    it("should accept multiple leaf types when updating", () => {
      effect.setLeafTypes(["oak", "ginkgo"]);

      expect(effect.leafTypes).toEqual(["oak", "ginkgo"]);

      expect(
        systems[0].engine.particles.every(
          (particle) => ["oak", "ginkgo"].includes(particle.leafType)
        )
      ).toBe(true);
    });

    it("should render after changing leaf types", () => {
      const initialRenderCalls = systems[0].renderCalls;

      effect.setLeafTypes(["maple"]);

      expect(systems[0].renderCalls).toBe(initialRenderCalls + 1);
    });

    it("should reject an empty leaf type array when updating", () => {
      expect(() => {
        effect.setLeafTypes([]);
      }).toThrow("leafTypes must contain valid types");
    });

    it("should reject unsupported leaf types when updating", () => {
      expect(() => {
        effect.setLeafTypes(["maple", "banana"]);
      }).toThrow("leafTypes must contain valid types");
    });
  });

  describe("particle updates", () => {
    it("should wrap particles around the horizontal boundaries", () => {
      const particle = systems[0].engine.particles[0];

      particle.x = -particle.size - 1;

      effect.updateParticles();

      expect(particle.x).toBe(
        effect.width + particle.size
      );
    });

    it("should respawn particles after they leave the bottom", () => {
      const particle = systems[0].engine.particles[0];

      particle.y = effect.height + particle.size + 1;

      effect.updateParticles();

      expect(particle.y).toBeLessThan(0);
    });
  });

  describe("lifecycle", () => {
    it("should start the effect", () => {
      effect.start();

      expect(effect.isRunning).toBe(true);
    });

    it("should pause the effect", () => {
      effect.start();
      effect.pause();

      expect(effect.isPaused).toBe(true);
    });

    it("should resume the effect", () => {
      effect.start();
      effect.pause();
      effect.resume();

      expect(effect.isPaused).toBe(false);
      expect(effect.isRunning).toBe(true);
    });

    it("should stop the effect", () => {
      effect.start();
      effect.stop();

      expect(effect.isRunning).toBe(false);
    });

    it("should destroy the effect", () => {
      effect.destroy();

      expect(effect.isDestroyed).toBe(true);
      expect(systems[0].destroyed).toBe(true);
    });

    it("should not destroy the effect twice", () => {
      effect.destroy();
      effect.destroy();

      expect(systems[0].destroyed).toBe(true);
    });

    it("should reject resizing after destruction", () => {
      effect.destroy();

      expect(() => {
        effect.resize(500, 400);
      }).toThrow("AutumnEffect has been destroyed");
    });
  });
});
