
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

import { SpringEffect } from "../src/seasons/SpringEffect.js";
import { SPRING_PARTICLE_TYPES } from "../src/seasons/spring.js";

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

describe("SpringEffect", () => {
  let effect;
  let canvas;

  beforeEach(() => {
    systems.length = 0;
    canvas = createCanvas();

    effect = new SpringEffect({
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
      const customEffect = new SpringEffect({
        canvas,
        intensity: 25,
        maxParticles: 100,
        random: () => 0.5
      });

      expect(customEffect.particleCount).toBe(25);
    });

    it("should support all particle types by default", () => {
      expect(effect.particleTypes).toEqual(
        SPRING_PARTICLE_TYPES
      );

      expect(
        systems[0].engine.particles.every(
          (particle) =>
            SPRING_PARTICLE_TYPES.includes(particle.particleType)
        )
      ).toBe(true);
    });

    it("should accept custom particle types", () => {
      new SpringEffect({
        canvas,
        particleTypes: ["petal"],
        random: () => 0.5
      });

      expect(
        systems[1].engine.particles.every(
          (particle) => particle.particleType === "petal"
        )
      ).toBe(true);
    });

    it("should support blossoms only", () => {
      new SpringEffect({
        canvas,
        particleTypes: ["blossom"],
        random: () => 0.5
      });

      expect(
        systems[1].engine.particles.every(
          (particle) => particle.particleType === "blossom"
        )
      ).toBe(true);
    });

    it("should reject an empty particle type array", () => {
      expect(() => {
        new SpringEffect({
          canvas,
          particleTypes: []
        });
      }).toThrow("particleTypes must contain valid types");
    });

    it("should reject unsupported particle types", () => {
      expect(() => {
        new SpringEffect({
          canvas,
          particleTypes: ["butterfly"]
        });
      }).toThrow("particleTypes must contain valid types");
    });

    it("should reject invalid intensity", () => {
      expect(() => {
        new SpringEffect({
          canvas,
          intensity: 101
        });
      }).toThrow("intensity must be between 1 and 100");
    });

    it("should reject invalid speed", () => {
      expect(() => {
        new SpringEffect({
          canvas,
          speed: 0
        });
      }).toThrow("speed must be positive");
    });

    it("should reject invalid wind", () => {
      expect(() => {
        new SpringEffect({
          canvas,
          wind: Infinity
        });
      }).toThrow("wind must be a finite number");
    });

    it("should reject invalid random values", () => {
      expect(() => {
        new SpringEffect({
          canvas,
          random: 123
        });
      }).toThrow("random must be a function");
    });

    it("should reject an empty color palette", () => {
      expect(() => {
        new SpringEffect({
          canvas,
          colors: []
        });
      }).toThrow(
        "colors must be a non-empty array of valid strings"
      );
    });

    it("should reject a missing canvas", () => {
      expect(() => {
        new SpringEffect({
          canvas: null
        });
      }).toThrow("A canvas element is required");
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

      effect.setSpeed(2);

      expect(particle.vy).toBe(particle.baseVy * 2);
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

    it("should update existing particles when particle types change", () => {
      effect.setParticleTypes(["petal"]);

      expect(effect.particleTypes).toEqual(["petal"]);

      expect(
        systems[0].engine.particles.every(
          (particle) => particle.particleType === "petal"
        )
      ).toBe(true);
    });

    it("should accept multiple particle types when updating", () => {
      effect.setParticleTypes(["petal", "blossom"]);

      expect(effect.particleTypes).toEqual([
        "petal",
        "blossom"
      ]);

      expect(
        systems[0].engine.particles.every(
          (particle) =>
            ["petal", "blossom"].includes(particle.particleType)
        )
      ).toBe(true);
    });

    it("should preserve original particle size when switching types repeatedly", () => {
      const particle = systems[0].engine.particles[0];
      const originalSize = particle.baseSize;

      effect.setParticleTypes(["blossom"]);

      expect(particle.size).toBeCloseTo(originalSize * 0.65);

      effect.setParticleTypes(["petal"]);

      expect(particle.size).toBe(originalSize);

      effect.setParticleTypes(["blossom"]);

      expect(particle.size).toBeCloseTo(originalSize * 0.65);
    });

    it("should render after changing particle types", () => {
      const initialRenderCalls = systems[0].renderCalls;

      effect.setParticleTypes(["petal"]);

      expect(systems[0].renderCalls).toBe(
        initialRenderCalls + 1
      );
    });

    it("should reject an empty particle type array when updating", () => {
      expect(() => {
        effect.setParticleTypes([]);
      }).toThrow("particleTypes must contain valid types");
    });

    it("should reject unsupported particle types when updating", () => {
      expect(() => {
        effect.setParticleTypes(["butterfly"]);
      }).toThrow("particleTypes must contain valid types");
    });
  });

  describe("particle updates", () => {
    it("should update particle flutter over time", () => {
      const particle = systems[0].engine.particles[0];

      const initialPhase = particle.phase;
      const initialSway = particle.swayOffset;

      effect.updateParticles(0.1);

      expect(particle.phase).toBeGreaterThan(initialPhase);
      expect(particle.swayOffset).not.toBe(initialSway);
    });

    it("should preserve particle position when delta time is zero", () => {
      const particle = systems[0].engine.particles[0];

      const initialX = particle.x;
      const initialPhase = particle.phase;

      effect.updateParticles(0);

      expect(particle.x).toBe(initialX);
      expect(particle.phase).toBe(initialPhase);
    });

    it("should maintain independent flutter phases", () => {
      const particles = systems[0].engine.particles;
      const [first, second] = particles;

      first.phase = 0;
      first.drift = 0.5;
      second.phase = Math.PI / 2;
      second.drift = 1.5;

      const deltaTime = 0.1;
      const expectedFirstPhase =
        first.phase + deltaTime * (1.5 + first.drift);
      const expectedSecondPhase =
        second.phase + deltaTime * (1.5 + second.drift);

      effect.updateParticles(deltaTime);

      expect(first.phase).toBeCloseTo(expectedFirstPhase);
      expect(second.phase).toBeCloseTo(expectedSecondPhase);
      expect(first.phase).not.toBe(second.phase);
    });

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
      }).toThrow("SpringEffect has been destroyed");
    });

    it("should reject starting after destruction", () => {
      effect.destroy();

      expect(() => {
        effect.start();
      }).toThrow("SpringEffect has been destroyed");
    });

    it("should reject resuming after destruction", () => {
      effect.destroy();

      expect(() => {
        effect.resume();
      }).toThrow("SpringEffect has been destroyed");
    });
  });
});
