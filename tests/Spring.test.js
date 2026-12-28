
import {
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  SPRING_COLORS,
  SPRING_PARTICLE_TYPES,
  createSpringParticle,
  drawSpringParticle
} from "../src/seasons/spring.js";

import { Particle } from "../src/core/Particle.js";

function createMockContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    bezierCurveTo: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn()
  };
}

describe("Spring", () => {
  describe("createSpringParticle", () => {
    it("should create a Particle instance", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600
      });

      expect(particle).toBeInstanceOf(Particle);
    });

    it("should generate coordinates within the canvas", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5
      });

      expect(particle.x).toBe(400);
      expect(particle.y).toBe(300);
    });

    it("should generate valid particle properties", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
        particleTypes: ["petal"]
      });

      expect(particle.vx).toBe(0);
      expect(particle.vy).toBe(34);
      expect(particle.size).toBe(8.5);
      expect(particle.opacity).toBe(0.825);
    });

    it("should assign a color from the spring palette", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600
      });

      expect(SPRING_COLORS).toContain(particle.color);
    });

    it("should assign a valid particle type", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600
      });

      expect(SPRING_PARTICLE_TYPES).toContain(
        particle.particleType
      );
    });

    it("should support selecting only petals", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        particleTypes: ["petal"]
      });

      expect(particle.particleType).toBe("petal");
    });

    it("should support selecting only blossoms", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        particleTypes: ["blossom"]
      });

      expect(particle.particleType).toBe("blossom");
      expect(particle.size).toBe(particle.baseSize * 0.65);
    });

    it("should preserve the original particle size", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        particleTypes: ["blossom"],
        random: () => 0.5
      });

      expect(particle.baseSize).toBe(8.5);
      expect(particle.size).toBeCloseTo(8.5 * 0.65);
    });

    it("should initialize drift and phase properties", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5
      });

      expect(particle.drift).toBe(1.25);
      expect(particle.phase).toBeCloseTo(Math.PI);
    });

    it("should reject an empty particle type array", () => {
      expect(() => {
        createSpringParticle({
          width: 800,
          height: 600,
          particleTypes: []
        });
      }).toThrow("particleTypes must contain valid types");
    });

    it("should reject an unsupported particle type", () => {
      expect(() => {
        createSpringParticle({
          width: 800,
          height: 600,
          particleTypes: ["butterfly"]
        });
      }).toThrow("particleTypes must contain valid types");
    });

    it("should reject invalid width", () => {
      expect(() => {
        createSpringParticle({
          width: 0,
          height: 600
        });
      }).toThrow("width must be a positive number");
    });

    it("should reject invalid height", () => {
      expect(() => {
        createSpringParticle({
          width: 800,
          height: -10
        });
      }).toThrow("height must be a positive number");
    });

    it("should reject a non-function random value", () => {
      expect(() => {
        createSpringParticle({
          width: 800,
          height: 600,
          random: 123
        });
      }).toThrow("random must be a function");
    });
  });

  describe("drawSpringParticle", () => {
    it("should draw a petal", () => {
      const context = createMockContext();

      const particle = new Particle({
        x: 100,
        y: 200,
        size: 12,
        opacity: 0.8,
        rotation: 1
      });

      particle.color = "#F9A8D4";
      particle.particleType = "petal";

      drawSpringParticle(context, particle);

      expect(context.save).toHaveBeenCalledTimes(1);
      expect(context.translate).toHaveBeenCalledWith(100, 200);
      expect(context.rotate).toHaveBeenCalledWith(1);
      expect(context.bezierCurveTo).toHaveBeenCalled();
      expect(context.fill).toHaveBeenCalledTimes(1);
      expect(context.stroke).toHaveBeenCalledTimes(1);
      expect(context.restore).toHaveBeenCalledTimes(1);
    });

    it("should draw a five-petal blossom", () => {
      const context = createMockContext();

      const particle = new Particle({
        x: 100,
        y: 200,
        size: 10,
        opacity: 1
      });

      particle.color = "#FBCFE8";
      particle.particleType = "blossom";

      drawSpringParticle(context, particle);

      expect(context.ellipse).toHaveBeenCalledTimes(5);
      expect(context.arc).toHaveBeenCalledTimes(1);
      expect(context.fill).toHaveBeenCalledTimes(6);
      expect(context.restore).toHaveBeenCalledTimes(1);
    });

    it("should use petal as the default drawing type", () => {
      const context = createMockContext();

      const particle = new Particle({
        size: 10,
        opacity: 1
      });

      particle.color = "#FDA4AF";

      drawSpringParticle(context, particle);

      expect(context.bezierCurveTo).toHaveBeenCalled();
      expect(context.restore).toHaveBeenCalledTimes(1);
    });

    it("should reject unsupported particle types", () => {
      const context = createMockContext();

      const particle = new Particle({
        size: 10,
        opacity: 1
      });

      particle.particleType = "butterfly";

      expect(() => {
        drawSpringParticle(context, particle);
      }).toThrow('Unsupported spring particle type: "butterfly"');
    });

    it("should restore canvas state after drawing", () => {
      const context = createMockContext();

      const particle = new Particle({
        size: 10,
        opacity: 1
      });

      particle.color = "#F9A8D4";
      particle.particleType = "petal";

      drawSpringParticle(context, particle);

      expect(context.restore).toHaveBeenCalledTimes(1);
    });
  });
});
