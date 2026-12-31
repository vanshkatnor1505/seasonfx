
import { describe, it, expect, vi, beforeEach } from "vitest";
import { SpringRenderer } from "../src/seasons/SpringRenderer.js";

function createGradient() {
  return {
    addColorStop: vi.fn(),
  };
}

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    clearRect: vi.fn(),

    createRadialGradient: vi.fn(() => createGradient()),
    createLinearGradient: vi.fn(() => createGradient()),

    fillRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),

    fill: vi.fn(),
    stroke: vi.fn(),

    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),

    set fillStyle(value) {
      this._fillStyle = value;
    },
    get fillStyle() {
      return this._fillStyle;
    },

    set strokeStyle(value) {
      this._strokeStyle = value;
    },
    get strokeStyle() {
      return this._strokeStyle;
    },
  };
}

function createPlant(overrides = {}) {
  return {
    x: 100,
    height: 35,
    targetHeight: 45,
    growth: 0.8,
    width: 2,
    lean: 3,

    leafCount: 4,
    leafSize: 4,
    leavesProgress: 1,

    flower: true,
    flowerSize: 4,
    flowerType: "daisy",
    flowerColor: "#FFFFFF",
    flowerRotation: 0,
    flowerBloom: 1,
    budProgress: 1,

    ...overrides,
  };
}

function createButterfly(overrides = {}) {
  return {
    x: 100,
    y: 80,
    size: 5,
    color: "#FF1493",
    vx: 10,
    direction: 1,
    wingPhase: 1,
    bobPhase: 0.5,
    bobAmount: 2,
    ...overrides,
  };
}

describe("SpringRenderer", () => {
  let context;
  let renderer;

  beforeEach(() => {
    context = createContext();
    renderer = new SpringRenderer(context);
  });

  describe("constructor", () => {
    it("stores a valid canvas context", () => {
      expect(renderer.context).toBe(context);
    });

    it("rejects a missing context", () => {
      expect(() => new SpringRenderer()).toThrow(TypeError);
    });

    it("rejects a context without save", () => {
      expect(
        () => new SpringRenderer({
          restore: vi.fn(),
        }),
      ).toThrow(TypeError);
    });

    it("rejects a context without restore", () => {
      expect(
        () => new SpringRenderer({
          save: vi.fn(),
        }),
      ).toThrow(TypeError);
    });
  });

  describe("clear", () => {
    it("clears the requested canvas dimensions", () => {
      renderer.clear(800, 400);

      expect(context.clearRect).toHaveBeenCalledWith(
        0,
        0,
        800,
        400,
      );
    });
  });

  describe("draw", () => {
    it("does nothing when context is missing", () => {
      renderer.draw(null, {
        initialized: true,
        width: 800,
        height: 400,
        plants: [],
      });

      expect(context.clearRect).not.toHaveBeenCalled();
    });

    it("does nothing when garden is missing", () => {
      renderer.draw(context, null);

      expect(context.clearRect).not.toHaveBeenCalled();
    });

    it("does nothing when garden is not initialized", () => {
      renderer.draw(context, {
        initialized: false,
        width: 800,
        height: 400,
        plants: [],
      });

      expect(context.clearRect).not.toHaveBeenCalled();
    });

    it("clears the garden drawing area", () => {
      const garden = {
        initialized: true,
        width: 800,
        height: 400,
        plants: [],
      };

      renderer.draw(context, garden);

      expect(context.clearRect).toHaveBeenCalledWith(
        0,
        0,
        800,
        400,
      );
    });

    it("draws the complete garden layers", () => {
      const garden = {
        initialized: true,
        width: 800,
        height: 400,
        plants: [],
      };

      const atmosphere = vi.spyOn(renderer, "drawAtmosphere");
      const ground = vi.spyOn(renderer, "drawGround");
      const backgroundGrass = vi.spyOn(renderer, "drawBackgroundGrass");
      const foregroundGrass = vi.spyOn(renderer, "drawForegroundGrass");

      renderer.draw(context, garden);

      expect(atmosphere).toHaveBeenCalledWith(context, 800, 400);
      expect(ground).toHaveBeenCalledWith(context, 800, 400);
      expect(backgroundGrass).toHaveBeenCalledWith(context, 800, 400);
      expect(foregroundGrass).toHaveBeenCalledWith(context, 800, 400);
    });

    it("draws every garden plant", () => {
      const plants = [
        createPlant(),
        createPlant({ x: 200 }),
        createPlant({ x: 300 }),
      ];

      const garden = {
        initialized: true,
        width: 800,
        height: 400,
        plants,
      };

      const drawPlant = vi.spyOn(renderer, "drawPlant");

      renderer.draw(context, garden);

      expect(drawPlant).toHaveBeenCalledTimes(3);
      expect(drawPlant).toHaveBeenNthCalledWith(
        1,
        context,
        plants[0],
        400,
      );
    });

    it("draws butterflies when the butterfly effect is initialized", () => {
      const butterflies = [
        createButterfly(),
        createButterfly({ x: 200 }),
      ];

      const effect = {
        initialized: true,
        butterflies,
      };

      const garden = {
        initialized: true,
        width: 800,
        height: 400,
        plants: [],
      };

      const drawButterfly = vi.spyOn(renderer, "drawButterfly");

      renderer.draw(context, garden, effect);

      expect(drawButterfly).toHaveBeenCalledTimes(2);
    });

    it("does not draw butterflies when the effect is not initialized", () => {
      const effect = {
        initialized: false,
        butterflies: [createButterfly()],
      };

      const garden = {
        initialized: true,
        width: 800,
        height: 400,
        plants: [],
      };

      const drawButterfly = vi.spyOn(renderer, "drawButterfly");

      renderer.draw(context, garden, effect);

      expect(drawButterfly).not.toHaveBeenCalled();
    });

    it("restores the outer canvas state after drawing", () => {
      renderer.draw(context, {
        initialized: true,
        width: 800,
        height: 400,
        plants: [],
      });

      expect(context.save).toHaveBeenCalled();
      expect(context.restore).toHaveBeenCalled();
    });

    it("restores the outer canvas state if a drawing method throws", () => {
      vi.spyOn(renderer, "drawAtmosphere").mockImplementation(() => {
        throw new Error("Drawing failed");
      });

      expect(() => {
        renderer.draw(context, {
          initialized: true,
          width: 800,
          height: 400,
          plants: [],
        });
      }).toThrow("Drawing failed");

      expect(context.restore).toHaveBeenCalled();
    });
  });

  describe("drawAtmosphere", () => {
    it("creates a radial atmosphere gradient", () => {
      renderer.drawAtmosphere(context, 800, 400);

      expect(context.createRadialGradient).toHaveBeenCalledWith(
        400,
        300,
        0,
        400,
        300,
        520,
      );
    });

    it("adds three atmosphere gradient stops", () => {
      renderer.drawAtmosphere(context, 800, 400);

      const gradient = context.createRadialGradient.mock.results[0].value;

      expect(gradient.addColorStop).toHaveBeenCalledTimes(3);
      expect(context.fillRect).toHaveBeenCalledWith(0, 0, 800, 400);
    });
  });

  describe("drawGround", () => {
    it("creates the ground gradient", () => {
      renderer.drawGround(context, 800, 400);

      expect(context.createLinearGradient).toHaveBeenCalledWith(
        0,
        387,
        0,
        400,
      );
    });

    it("draws the ground and soil boundary", () => {
      renderer.drawGround(context, 800, 400);

      expect(context.fillRect).toHaveBeenCalled();
      expect(context.closePath).toHaveBeenCalled();
      expect(context.fill).toHaveBeenCalled();
    });

    it("draws soil details and fine grass", () => {
      renderer.drawGround(context, 800, 400);

      expect(context.ellipse).toHaveBeenCalled();
      expect(context.quadraticCurveTo).toHaveBeenCalled();
      expect(context.stroke).toHaveBeenCalled();
    });
  });

  describe("background and foreground grass", () => {
    it("draws background grass blades", () => {
      renderer.drawBackgroundGrass(context, 300, 200);

      expect(context.moveTo).toHaveBeenCalled();
      expect(context.quadraticCurveTo).toHaveBeenCalled();
      expect(context.stroke).toHaveBeenCalled();
    });

    it("draws foreground grass blades", () => {
      renderer.drawForegroundGrass(context, 300, 200);

      expect(context.moveTo).toHaveBeenCalled();
      expect(context.quadraticCurveTo).toHaveBeenCalled();
      expect(context.stroke).toHaveBeenCalled();
    });

    it("restores canvas state after drawing grass", () => {
      renderer.drawBackgroundGrass(context, 300, 200);
      renderer.drawForegroundGrass(context, 300, 200);

      expect(context.save).toHaveBeenCalledTimes(2);
      expect(context.restore).toHaveBeenCalledTimes(2);
    });
  });

  describe("drawPlant", () => {
    it("skips a missing plant", () => {
      renderer.drawPlant(context, null, 400);

      expect(context.save).not.toHaveBeenCalled();
    });

    it("skips a plant with no height", () => {
      renderer.drawPlant(
        context,
        createPlant({ height: 0 }),
        400,
      );

      expect(context.save).not.toHaveBeenCalled();
    });

    it("skips a plant with no growth", () => {
      renderer.drawPlant(
        context,
        createPlant({ growth: 0 }),
        400,
      );

      expect(context.save).not.toHaveBeenCalled();
    });

    it("draws the stem and leaves", () => {
      const plant = createPlant();

      const stem = vi.spyOn(renderer, "drawStem");
      const leaves = vi.spyOn(renderer, "drawLeaves");

      renderer.drawPlant(context, plant, 400);

      expect(stem).toHaveBeenCalled();
      expect(leaves).toHaveBeenCalled();
    });

    it("draws a flower when its bud has started forming", () => {
      const plant = createPlant({
        flower: true,
        budProgress: 0.5,
      });

      const flower = vi.spyOn(renderer, "drawFlower");

      renderer.drawPlant(context, plant, 400);

      expect(flower).toHaveBeenCalledWith(
        context,
        expect.any(Number),
        expect.any(Number),
        plant,
      );
    });

    it("does not draw a flower when the plant has no flower", () => {
      const flower = vi.spyOn(renderer, "drawFlower");

      renderer.drawPlant(
        context,
        createPlant({ flower: false }),
        400,
      );

      expect(flower).not.toHaveBeenCalled();
    });

    it("draws a bud when bloom has not started", () => {
      const plant = createPlant({
        flowerBloom: 0,
        budProgress: 0.5,
      });

      const bud = vi.spyOn(renderer, "drawFlowerBud");

      renderer.drawPlant(context, plant, 400);

      expect(bud).toHaveBeenCalled();
    });

    it("restores canvas state after drawing a plant", () => {
      renderer.drawPlant(context, createPlant(), 400);

      expect(context.save).toHaveBeenCalled();
      expect(context.restore).toHaveBeenCalled();
    });
  });

  describe("drawStem", () => {
    it("draws a curved stem", () => {
      renderer.drawStem(
        context,
        createPlant(),
        387,
        103,
        352,
      );

      expect(context.createLinearGradient).toHaveBeenCalled();
      expect(context.bezierCurveTo).toHaveBeenCalled();
      expect(context.stroke).toHaveBeenCalled();
    });

    it("draws the central stem highlight", () => {
      renderer.drawStem(
        context,
        createPlant(),
        387,
        103,
        352,
      );

      expect(context.quadraticCurveTo).toHaveBeenCalled();
      expect(context.stroke).toHaveBeenCalledTimes(2);
    });
  });

  describe("drawLeaves", () => {
    it("draws visible leaves based on leaf progress", () => {
      const plant = createPlant({
        leafCount: 4,
        leavesProgress: 1,
      });

      renderer.drawLeaves(context, plant, 387, 103, 352);

      expect(context.createLinearGradient).toHaveBeenCalledTimes(4);
      expect(context.fill).toHaveBeenCalledTimes(4);
    });

    it("does not draw leaves when leaf progress is zero", () => {
      const plant = createPlant({
        leafCount: 4,
        leavesProgress: 0,
      });

      renderer.drawLeaves(context, plant, 387, 103, 352);

      expect(context.fill).not.toHaveBeenCalled();
    });

    it("falls back to growth when leavesProgress is undefined", () => {
      const plant = createPlant({
        leafCount: 4,
        leavesProgress: undefined,
        growth: 0.5,
      });

      renderer.drawLeaves(context, plant, 387, 103, 352);

      expect(context.fill).toHaveBeenCalled();
    });
  });

  describe("drawFlower", () => {
    it("does nothing when the bud has not started", () => {
      renderer.drawFlower(
        context,
        100,
        100,
        createPlant({ budProgress: 0 }),
      );

      expect(context.save).not.toHaveBeenCalled();
    });

    it("draws a bud before the petals open", () => {
      const bud = vi.spyOn(renderer, "drawFlowerBud");

      renderer.drawFlower(
        context,
        100,
        100,
        createPlant({
          budProgress: 0.5,
          flowerBloom: 0,
        }),
      );

      expect(bud).toHaveBeenCalled();
    });

    it.each([
      "tulip",
      "cosmos",
      "daisy",
      "marigold",
      "poppy",
      "bellflower",
    ])("draws the %s flower variant", (flowerType) => {
      const method = {
        tulip: "drawTulip",
        cosmos: "drawCosmos",
        daisy: "drawDaisy",
        marigold: "drawMarigold",
        poppy: "drawPoppy",
        bellflower: "drawBellflower",
      }[flowerType];

      const drawVariant = vi.spyOn(renderer, method);

      renderer.drawFlower(
        context,
        100,
        100,
        createPlant({
          flowerType,
          budProgress: 1,
          flowerBloom: 1,
        }),
      );

      expect(drawVariant).toHaveBeenCalled();
    });

    it("uses daisy as the fallback for unknown flower types", () => {
      const daisy = vi.spyOn(renderer, "drawDaisy");

      renderer.drawFlower(
        context,
        100,
        100,
        createPlant({
          flowerType: "unknown",
          budProgress: 1,
          flowerBloom: 1,
        }),
      );

      expect(daisy).toHaveBeenCalled();
    });

    it("clamps bloom and bud progress to valid ranges", () => {
      const tulip = vi.spyOn(renderer, "drawTulip");

      renderer.drawFlower(
        context,
        100,
        100,
        createPlant({
          flowerType: "tulip",
          budProgress: 2,
          flowerBloom: 2,
        }),
      );

      expect(tulip).toHaveBeenCalledWith(
        context,
        expect.any(Number),
        1,
        expect.any(String),
      );
    });
  });

  describe("drawFlowerBud", () => {
    it("draws the green bud and colored flower tip", () => {
      renderer.drawFlowerBud(context, 5, 0.5, "#FF1493");

      expect(context.ellipse).toHaveBeenCalled();
      expect(context.fill).toHaveBeenCalled();
    });

    it("scales the bud according to growth progress", () => {
      renderer.drawFlowerBud(context, 5, 0.5, "#FF1493");

      expect(context.scale).toHaveBeenCalledWith(0.675, 0.675);
    });
  });

  describe("drawOrganicPetal", () => {
    it("draws a gradient-filled petal", () => {
      renderer.drawOrganicPetal(context, {
        angle: 1,
        length: 10,
        width: 4,
        color: "#FF1493",
      });

      expect(context.rotate).toHaveBeenCalledWith(1);
      expect(context.bezierCurveTo).toHaveBeenCalledTimes(2);
      expect(context.fill).toHaveBeenCalled();
      expect(context.stroke).toHaveBeenCalled();
    });

    it("supports solid-color petals without a gradient", () => {
      renderer.drawOrganicPetal(context, {
        angle: 0,
        length: 10,
        width: 4,
        color: "#FF1493",
        gradient: false,
      });

      expect(context.createLinearGradient).not.toHaveBeenCalled();
      expect(context.fill).toHaveBeenCalled();
    });
  });

  describe("flower variants", () => {
    it("draws three overlapping tulip petals", () => {
      renderer.drawTulip(context, 5, 1, "#EF233C");

      expect(context.bezierCurveTo).toHaveBeenCalledTimes(6);
      expect(context.fill).toHaveBeenCalledTimes(3);
    });

    it("draws eight cosmos petals", () => {
      const petal = vi.spyOn(renderer, "drawOrganicPetal");

      renderer.drawCosmos(context, 5, 1, "#FF1493");

      expect(petal).toHaveBeenCalledTimes(8);
    });

    it("draws ten daisy petals", () => {
      const petal = vi.spyOn(renderer, "drawOrganicPetal");

      renderer.drawDaisy(context, 5, 1, "#FFFFFF");

      expect(petal).toHaveBeenCalledTimes(10);
    });

    it("draws three marigold petal layers", () => {
      const petal = vi.spyOn(renderer, "drawOrganicPetal");

      renderer.drawMarigold(context, 5, 1, "#FF6D00");

      expect(petal).toHaveBeenCalledTimes(39);
    });

    it("draws five poppy petals and a dark center", () => {
      const petal = vi.spyOn(renderer, "drawOrganicPetal");

      renderer.drawPoppy(context, 5, 1, "#E63946");

      expect(petal).toHaveBeenCalledTimes(5);
      expect(context.arc).toHaveBeenCalledTimes(2);
    });

    it("draws the bellflower shape", () => {
      renderer.drawBellflower(context, 5, 1, "#4361EE");

      expect(context.bezierCurveTo).toHaveBeenCalledTimes(2);
      expect(context.quadraticCurveTo).toHaveBeenCalled();
      expect(context.fill).toHaveBeenCalled();
    });
  });

  describe("drawFlowerCenter", () => {
    it("draws the flower center and pollen dots", () => {
      renderer.drawFlowerCenter(context, 3);

      expect(context.createRadialGradient).toHaveBeenCalled();
      expect(context.arc).toHaveBeenCalledTimes(8);
      expect(context.fill).toHaveBeenCalledTimes(8);
    });
  });

  describe("drawButterfly", () => {
    it("draws a butterfly with wings and body", () => {
      renderer.drawButterfly(context, createButterfly());

      expect(context.translate).toHaveBeenCalled();
      expect(context.scale).toHaveBeenCalled();
      expect(context.rotate).toHaveBeenCalled();
      expect(context.bezierCurveTo).toHaveBeenCalled();
      expect(context.ellipse).toHaveBeenCalled();
    });

    it("draws four wings", () => {
      const wing = vi.spyOn(renderer, "drawButterflyWing");

      renderer.drawButterfly(context, createButterfly());

      expect(wing).toHaveBeenCalledTimes(4);
      expect(wing).toHaveBeenCalledWith(
        context,
        expect.any(Object),
        expect.any(Number),
        "lower",
      );
    });

    it("draws both antennae", () => {
      renderer.drawButterfly(context, createButterfly());

      expect(context.bezierCurveTo).toHaveBeenCalled();
      expect(context.arc).toHaveBeenCalled();
    });
  });

  describe("drawButterflyWing", () => {
    it("draws an upper wing", () => {
      renderer.drawButterflyWing(
        context,
        createButterfly(),
        12,
        "upper",
      );

      expect(context.bezierCurveTo).toHaveBeenCalledTimes(3);
      expect(context.fill).toHaveBeenCalled();
      expect(context.stroke).toHaveBeenCalled();
    });

    it("draws a lower wing", () => {
      renderer.drawButterflyWing(
        context,
        createButterfly(),
        12,
        "lower",
      );

      expect(context.bezierCurveTo).toHaveBeenCalledTimes(3);
      expect(context.fill).toHaveBeenCalled();
    });
  });

  describe("drawButterflyVeins", () => {
    it("draws five upper wing veins", () => {
      renderer.drawButterflyVeins(
        context,
        12,
        true,
        "#FF1493",
      );

      expect(context.quadraticCurveTo).toHaveBeenCalledTimes(5);
      expect(context.stroke).toHaveBeenCalledTimes(5);
    });

    it("draws five lower wing veins", () => {
      renderer.drawButterflyVeins(
        context,
        12,
        false,
        "#FF1493",
      );

      expect(context.quadraticCurveTo).toHaveBeenCalledTimes(5);
    });
  });

  describe("drawButterflySpots", () => {
    it("draws three upper wing spots", () => {
      renderer.drawButterflySpots(
        context,
        12,
        true,
        "#FF1493",
      );

      expect(context.arc).toHaveBeenCalledTimes(6);
      expect(context.fill).toHaveBeenCalledTimes(6);
    });

    it("draws two lower wing spots", () => {
      renderer.drawButterflySpots(
        context,
        12,
        false,
        "#FF1493",
      );

      expect(context.arc).toHaveBeenCalledTimes(4);
    });
  });

  describe("adjustButterflyColor", () => {
    it("lightens a hex color", () => {
      expect(
        renderer.adjustButterflyColor("#000000", 0.5),
      ).toBe("#808080");
    });

    it("darkens a hex color", () => {
      expect(
        renderer.adjustButterflyColor("#FFFFFF", -0.5),
      ).toBe("#808080");
    });

    it("does not modify a color when adjustment is zero", () => {
      expect(
        renderer.adjustButterflyColor("#EF233C", 0),
      ).toBe("#ef233c");
    });

    it("supports uppercase hex input", () => {
      expect(
        renderer.adjustButterflyColor("#ABCDEF", 0),
      ).toBe("#abcdef");
    });

    it("returns invalid hex colors unchanged", () => {
      expect(
        renderer.adjustButterflyColor("red", 0.5),
      ).toBe("red");
    });

    it("returns non-six-digit hex colors unchanged", () => {
      expect(
        renderer.adjustButterflyColor("#FFF", 0.5),
      ).toBe("#FFF");
    });
  });

  describe("destroy", () => {
    it("releases the stored context reference", () => {
      renderer.destroy();

      expect(renderer.context).toBeNull();
    });
  });
});
