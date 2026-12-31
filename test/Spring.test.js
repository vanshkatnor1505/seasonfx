
import { describe, expect, it, vi } from "vitest";

import { Particle } from "../src/core/Particle.js";

import {
  SPRING_COLORS,
  SPRING_PARTICLE_TYPES,
  createSpringParticle,
  drawSpringParticle,
} from "../src/seasons/spring.js";

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),

    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),

    fill: vi.fn(),
    stroke: vi.fn(),

    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "",
    lineJoin: "",
  };
}

function createParticle(overrides = {}) {
  return {
    x: 100,
    y: 150,
    size: 10,
    opacity: 0.8,
    rotation: 1.2,
    color: "#F9A8D4",
    particleType: "petal",
    ...overrides,
  };
}

describe("Spring particles", () => {
  describe("constants", () => {
    it("exports the expected spring colors", () => {
      expect(SPRING_COLORS).toEqual([
        "#F9A8D4",
        "#FBCFE8",
        "#FDA4AF",
        "#FDBA74",
        "#C4B5FD",
        "#FFFFFF",
      ]);
    });

    it("exports petal and blossom particle types", () => {
      expect(SPRING_PARTICLE_TYPES).toEqual([
        "petal",
        "blossom",
      ]);
    });
  });

  describe("createSpringParticle", () => {
    it("creates an instance of Particle", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle).toBeInstanceOf(Particle);
    });

    it("rejects invalid width values", () => {
      for (const width of [0, -1, NaN, Infinity, -Infinity]) {
        expect(() =>
          createSpringParticle({
            width,
            height: 600,
          }),
        ).toThrow(RangeError);
      }
    });

    it("rejects invalid height values", () => {
      for (const height of [0, -1, NaN, Infinity, -Infinity]) {
        expect(() =>
          createSpringParticle({
            width: 800,
            height,
          }),
        ).toThrow(RangeError);
      }
    });

    it("rejects a non-function random source", () => {
      expect(() =>
        createSpringParticle({
          width: 800,
          height: 600,
          random: 123,
        }),
      ).toThrow(TypeError);
    });

    it("rejects an empty particle type array", () => {
      expect(() =>
        createSpringParticle({
          width: 800,
          height: 600,
          particleTypes: [],
        }),
      ).toThrow(TypeError);
    });

    it("rejects invalid particle types", () => {
      expect(() =>
        createSpringParticle({
          width: 800,
          height: 600,
          particleTypes: ["petal", "invalid"],
        }),
      ).toThrow(TypeError);
    });

    it("rejects a non-array particleTypes value", () => {
      expect(() =>
        createSpringParticle({
          width: 800,
          height: 600,
          particleTypes: "petal",
        }),
      ).toThrow(TypeError);
    });

    it("generates particle positions within the canvas dimensions", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.x).toBe(400);
      expect(particle.y).toBe(300);
    });

    it("generates horizontal velocity within the expected range", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.vx).toBe(0);
    });

    it("generates downward velocity within the expected range", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.vy).toBe(34);
    });

    it("generates particle sizes within the expected range", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.baseSize).toBe(8.5);
    });

    it("generates opacity within the expected range", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.opacity).toBeCloseTo(0.825);
    });

    it("generates rotation within a full circle", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.rotation).toBeCloseTo(Math.PI);
    });

    it("generates rotation speed within the expected range", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.rotationSpeed).toBe(0);
    });

    it("assigns a color from the spring palette", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(SPRING_COLORS).toContain(particle.color);
    });

    it("creates a petal when only petal type is allowed", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
        particleTypes: ["petal"],
      });

      expect(particle.particleType).toBe("petal");
    });

    it("creates a blossom when only blossom type is allowed", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
        particleTypes: ["blossom"],
      });

      expect(particle.particleType).toBe("blossom");
    });

    it("reduces blossom size while preserving its original base size", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
        particleTypes: ["blossom"],
      });

      expect(particle.baseSize).toBe(8.5);
      expect(particle.size).toBeCloseTo(8.5 * 0.65);
    });

    it("does not reduce petal size", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
        particleTypes: ["petal"],
      });

      expect(particle.size).toBe(particle.baseSize);
    });

    it("adds natural drift variation", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.drift).toBe(1.25);
    });

    it("assigns a phase within a full circle", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.5,
      });

      expect(particle.phase).toBeCloseTo(Math.PI);
    });

    it("supports deterministic particle generation", () => {
      const random = vi.fn(() => 0.5);

      createSpringParticle({
        width: 800,
        height: 600,
        random,
      });

      expect(random).toHaveBeenCalled();
    });

    it("uses the supplied particle type choices", () => {
      const particle = createSpringParticle({
        width: 800,
        height: 600,
        random: () => 0.99,
        particleTypes: ["petal", "blossom"],
      });

      expect(particle.particleType).toBe("blossom");
    });
  });

  describe("drawSpringParticle", () => {
    it("throws for an unsupported particle type", () => {
      const context = createContext();

      expect(() =>
        drawSpringParticle(
          context,
          createParticle({
            particleType: "invalid",
          }),
        ),
      ).toThrow(RangeError);

      expect(context.save).not.toHaveBeenCalled();
    });

    it("uses petal as the default particle type", () => {
      const context = createContext();
      const particle = createParticle();

      delete particle.particleType;

      drawSpringParticle(context, particle);

      expect(context.bezierCurveTo).toHaveBeenCalledTimes(2);
    });

    it("saves and restores the drawing context", () => {
      const context = createContext();

      drawSpringParticle(context, createParticle());

      expect(context.save).toHaveBeenCalledTimes(1);
      expect(context.restore).toHaveBeenCalledTimes(1);
    });

    it("translates the context to the particle position", () => {
      const context = createContext();

      drawSpringParticle(context, createParticle());

      expect(context.translate).toHaveBeenCalledWith(100, 150);
    });

    it("rotates the context using particle rotation", () => {
      const context = createContext();

      drawSpringParticle(context, createParticle());

      expect(context.rotate).toHaveBeenCalledWith(1.2);
    });

    it("applies particle opacity", () => {
      const context = createContext();

      drawSpringParticle(
        context,
        createParticle({ opacity: 0.6 }),
      );

      expect(context.globalAlpha).toBe(0.6);
    });

    it("applies particle color", () => {
      const context = createContext();

      drawSpringParticle(
        context,
        createParticle({ color: "#FDBA74" }),
      );

      expect(context.fillStyle).toBe("#FDBA74");
    });

    it("configures the petal stroke style", () => {
      const context = createContext();

      drawSpringParticle(context, createParticle({ size: 10 }));

      expect(context.strokeStyle).toBe(
        "rgba(255,255,255,0.55)",
      );
      expect(context.lineWidth).toBeCloseTo(0.45);
      expect(context.lineCap).toBe("round");
      expect(context.lineJoin).toBe("round");
    });

    it("uses a minimum stroke width for small particles", () => {
      const context = createContext();

      drawSpringParticle(
        context,
        createParticle({ size: 2 }),
      );

      expect(context.lineWidth).toBe(0.4);
    });

    describe("petal drawing", () => {
      it("draws a petal using two bezier curves", () => {
        const context = createContext();

        drawSpringParticle(
          context,
          createParticle({
            size: 10,
            particleType: "petal",
          }),
        );

        expect(context.beginPath).toHaveBeenCalledTimes(2);
        expect(context.bezierCurveTo).toHaveBeenCalledTimes(2);
      });

      it("fills the petal shape", () => {
        const context = createContext();

        drawSpringParticle(context, createParticle());

        expect(context.fill).toHaveBeenCalledTimes(1);
      });

      it("draws a central petal vein", () => {
        const context = createContext();

        drawSpringParticle(context, createParticle());

        expect(context.moveTo).toHaveBeenCalledWith(0, -6.5);
        expect(context.lineTo).toHaveBeenCalledWith(0, 6.5);
        expect(context.stroke).toHaveBeenCalledTimes(1);
      });
    });

    describe("blossom drawing", () => {
      it("draws five blossom petals", () => {
        const context = createContext();

        drawSpringParticle(
          context,
          createParticle({
            particleType: "blossom",
          }),
        );

        expect(context.ellipse).toHaveBeenCalledTimes(5);
      });

      it("fills each blossom petal", () => {
        const context = createContext();

        drawSpringParticle(
          context,
          createParticle({
            particleType: "blossom",
          }),
        );

        expect(context.fill).toHaveBeenCalledTimes(6);
      });

      it("draws a central flower center", () => {
        const context = createContext();

        drawSpringParticle(
          context,
          createParticle({
            particleType: "blossom",
            size: 10,
          }),
        );

        expect(context.arc).toHaveBeenCalledWith(
          0,
          0,
          2,
          0,
          Math.PI * 2,
        );
      });

      it("uses a golden color for the blossom center", () => {
        const context = createContext();

        drawSpringParticle(
          context,
          createParticle({
            particleType: "blossom",
          }),
        );

        expect(context.fillStyle).toBe("#FBBF24");
      });

      it("uses different rotation angles for blossom petals", () => {
        const context = createContext();

        drawSpringParticle(
          context,
          createParticle({
            particleType: "blossom",
            size: 10,
          }),
        );

        const angles = context.ellipse.mock.calls.map(
          (call) => call[4],
        );

        expect(angles).toHaveLength(5);
        expect(new Set(angles).size).toBe(5);
      });
    });

    it("restores the context even if drawing throws", () => {
      const context = createContext();

      context.bezierCurveTo.mockImplementation(() => {
        throw new Error("Drawing failed");
      });

      expect(() =>
        drawSpringParticle(context, createParticle()),
      ).toThrow("Drawing failed");

      expect(context.save).toHaveBeenCalledTimes(1);
      expect(context.restore).toHaveBeenCalledTimes(1);
    });
  });
});
