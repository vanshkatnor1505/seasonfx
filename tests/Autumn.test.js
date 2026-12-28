
import {
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  AUTUMN_COLORS,
  AUTUMN_LEAF_TYPES,
  createAutumnLeaf,
  drawAutumnLeaf
} from "../src/seasons/autumn.js";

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
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn()
  };
}

describe("Autumn", () => {
  describe("createAutumnLeaf", () => {
    it("should create a Particle instance", () => {
      const leaf = createAutumnLeaf({
        width: 800,
        height: 600
      });

      expect(leaf).toBeInstanceOf(Particle);
    });

    it("should generate coordinates within the canvas", () => {
      const leaf = createAutumnLeaf({
        width: 800,
        height: 600,
        random: () => 0.5
      });

      expect(leaf.x).toBeGreaterThanOrEqual(0);
      expect(leaf.x).toBeLessThanOrEqual(800);

      expect(leaf.y).toBeGreaterThanOrEqual(0);
      expect(leaf.y).toBeLessThanOrEqual(600);
    });

    it("should generate valid particle properties", () => {
      const leaf = createAutumnLeaf({
        width: 800,
        height: 600,
        random: () => 0.5
      });

      expect(leaf.vy).toBe(47.5);
      expect(leaf.size).toBe(12);
      expect(leaf.opacity).toBe(0.825);
    });

    it("should assign a color from the autumn palette", () => {
      const leaf = createAutumnLeaf({
        width: 800,
        height: 600
      });

      expect(AUTUMN_COLORS).toContain(leaf.color);
    });

    it("should use deterministic values when random is injected", () => {
      const leaf = createAutumnLeaf({
        width: 100,
        height: 200,
        random: () => 0.5
      });

      expect(leaf.x).toBe(50);
      expect(leaf.y).toBe(100);
      expect(leaf.vx).toBe(0);
      expect(leaf.rotation).toBeCloseTo(Math.PI);
    });

    it("should assign a valid leaf type", () => {
      const leaf = createAutumnLeaf({
        width: 800,
        height: 600
      });

      expect(AUTUMN_LEAF_TYPES).toContain(leaf.leafType);
    });

    it("should support selecting only maple leaves", () => {
      const leaf = createAutumnLeaf({
        width: 800,
        height: 600,
        leafTypes: ["maple"],
        random: () => 0.5
      });

      expect(leaf.leafType).toBe("maple");
    });

    it("should support selecting multiple leaf types", () => {
      const leaf = createAutumnLeaf({
        width: 800,
        height: 600,
        leafTypes: ["maple", "oak"],
        random: () => 0.9
      });

      expect(["maple", "oak"]).toContain(leaf.leafType);
    });

    it("should reject an empty leaf type array", () => {
      expect(() => {
        createAutumnLeaf({
          width: 800,
          height: 600,
          leafTypes: []
        });
      }).toThrow("leafTypes must contain valid types");
    });

    it("should reject an unsupported leaf type", () => {
      expect(() => {
        createAutumnLeaf({
          width: 800,
          height: 600,
          leafTypes: ["palm"]
        });
      }).toThrow("leafTypes must contain valid types");
    });

    it("should reject invalid width", () => {
      expect(() => {
        createAutumnLeaf({
          width: 0,
          height: 600
        });
      }).toThrow("width must be a positive number");
    });

    it("should reject invalid height", () => {
      expect(() => {
        createAutumnLeaf({
          width: 800,
          height: -10
        });
      }).toThrow("height must be a positive number");
    });

    it("should reject a non-function random value", () => {
      expect(() => {
        createAutumnLeaf({
          width: 800,
          height: 600,
          random: 123
        });
      }).toThrow("random must be a function");
    });
  });

  describe("drawAutumnLeaf", () => {
    it.each(AUTUMN_LEAF_TYPES)(
      "should draw the %s leaf variant",
      (leafType) => {
        const context = createMockContext();

        const leaf = new Particle({
          x: 100,
          y: 200,
          size: 12,
          opacity: 0.8,
          rotation: 1
        });

        leaf.color = "#D97706";
        leaf.leafType = leafType;

        drawAutumnLeaf(context, leaf);

        expect(context.save).toHaveBeenCalledTimes(1);
        expect(context.translate).toHaveBeenCalledWith(100, 200);
        expect(context.rotate).toHaveBeenCalledWith(1);
        expect(context.beginPath).toHaveBeenCalled();
        expect(context.fill).toHaveBeenCalledTimes(1);
        expect(context.stroke).toHaveBeenCalledTimes(1);
        expect(context.restore).toHaveBeenCalledTimes(1);
      }
    );

    it("should use classic as the default drawing variant", () => {
      const context = createMockContext();

      const leaf = new Particle({
        size: 10,
        opacity: 1
      });

      leaf.color = "#EA580C";

      drawAutumnLeaf(context, leaf);

      expect(context.bezierCurveTo).toHaveBeenCalled();
      expect(context.restore).toHaveBeenCalledTimes(1);
    });

    it("should reject unsupported leaf types", () => {
      const context = createMockContext();

      const leaf = new Particle({
        size: 10,
        opacity: 1
      });

      leaf.leafType = "palm";

      expect(() => {
        drawAutumnLeaf(context, leaf);
      }).toThrow('Unsupported leaf type: "palm"');
    });

    it("should restore canvas state after drawing", () => {
      const context = createMockContext();

      const leaf = new Particle({
        size: 10,
        opacity: 1
      });

      leaf.leafType = "maple";
      leaf.color = "#EA580C";

      drawAutumnLeaf(context, leaf);

      expect(context.restore).toHaveBeenCalledTimes(1);
    });
  });
});
