
import { describe, expect, it, vi } from "vitest";

import { SpringGarden } from "../src/seasons/SpringGarden.js";

function createGarden(options = {}) {
  return new SpringGarden({
    random: () => 0.5,
    ...options,
  });
}

function createGrowingPlant(overrides = {}) {
  return {
    x: 100,
    height: 0,
    targetHeight: 40,
    growth: 0,
    growthDelay: 0,
    growthElapsed: 0,
    growthDuration: 4,
    width: 2,
    lean: 0,
    leafCount: 3,
    leafSize: 4,
    leafPhase: 0,
    leavesProgress: 0,
    flower: true,
    flowerSize: 4,
    flowerType: "tulip",
    flowerColor: "#EF233C",
    flowerRotation: 0,
    budProgress: 0,
    flowerBloom: 0,
    bloomStart: 0.75,
    swayPhase: 0,
    swaySpeed: 1,
    swayAmount: 1,
    ...overrides,
  };
}

describe("SpringGarden", () => {
  describe("constructor", () => {
    it("uses the default configuration", () => {
      const garden = createGarden();

      expect(garden.growthSpeed).toBe(1);
      expect(garden.maxHeight).toBe(45);
      expect(garden.density).toBe(0.7);
      expect(garden.flowerProbability).toBe(0.95);
      expect(garden.random).toBeTypeOf("function");
    });

    it("accepts custom configuration", () => {
      const garden = createGarden({
        growthSpeed: 2,
        maxHeight: 80,
        density: 0.5,
        flowerProbability: 0.4,
      });

      expect(garden.growthSpeed).toBe(2);
      expect(garden.maxHeight).toBe(80);
      expect(garden.density).toBe(0.5);
      expect(garden.flowerProbability).toBe(0.4);
    });

    it("initializes with an empty plant collection", () => {
      const garden = createGarden();

      expect(garden.plants).toEqual([]);
      expect(garden.plantCount).toBe(0);
    });

    it("starts uninitialized and inactive", () => {
      const garden = createGarden();

      expect(garden.initialized).toBe(false);
      expect(garden.active).toBe(false);
      expect(garden.destroyed).toBe(false);
      expect(garden.isInitialized).toBe(false);
      expect(garden.isActive).toBe(false);
    });

    it("starts with zero elapsed time", () => {
      const garden = createGarden();

      expect(garden.elapsedTime).toBe(0);
    });

    it("rejects invalid growth speed", () => {
      for (const growthSpeed of [0, -1, NaN, Infinity]) {
        expect(() =>
          createGarden({ growthSpeed }),
        ).toThrow(RangeError);
      }
    });

    it("rejects invalid maximum height", () => {
      for (const maxHeight of [0, -1, NaN, Infinity]) {
        expect(() =>
          createGarden({ maxHeight }),
        ).toThrow(RangeError);
      }
    });

    it("rejects density outside the supported range", () => {
      for (const density of [0, -0.1, 1.1, NaN, Infinity]) {
        expect(() =>
          createGarden({ density }),
        ).toThrow(RangeError);
      }
    });

    it("accepts density equal to one", () => {
      const garden = createGarden({ density: 1 });

      expect(garden.density).toBe(1);
    });

    it("rejects flower probability outside the supported range", () => {
      for (const flowerProbability of [-0.1, 1.1, NaN, Infinity]) {
        expect(() =>
          createGarden({ flowerProbability }),
        ).toThrow(RangeError);
      }
    });

    it("accepts flower probability equal to zero", () => {
      const garden = createGarden({
        flowerProbability: 0,
      });

      expect(garden.flowerProbability).toBe(0);
    });

    it("accepts flower probability equal to one", () => {
      const garden = createGarden({
        flowerProbability: 1,
      });

      expect(garden.flowerProbability).toBe(1);
    });

    it("rejects a non-function random source", () => {
      expect(() =>
        createGarden({ random: 123 }),
      ).toThrow(TypeError);
    });
  });

  describe("random helpers", () => {
    it("generates a value within the requested range", () => {
      const garden = createGarden({
        random: () => 0.5,
      });

      expect(garden.getRandom(10, 20)).toBe(15);
    });

    it("returns the minimum when random returns zero", () => {
      const garden = createGarden({
        random: () => 0,
      });

      expect(garden.getRandom(10, 20)).toBe(10);
    });

    it("returns a value approaching the maximum when random approaches one", () => {
      const garden = createGarden({
        random: () => 0.999,
      });

      expect(garden.getRandom(10, 20)).toBeCloseTo(19.99);
    });

    it("selects a flower variant and one of its colors", () => {
      const garden = createGarden({
        random: () => 0,
      });

      const flower = garden.getRandomFlower();

      expect(flower).toEqual({
        type: "tulip",
        color: "#EF233C",
      });
    });

    it("selects different flower variants based on randomness", () => {
      const garden = createGarden({
        random: () => 0.99,
      });

      const flower = garden.getRandomFlower();

      expect(flower.type).toBe("bellflower");
      expect(["#4361EE", "#7209B7", "#3A86FF"]).toContain(
        flower.color,
      );
    });

    it("returns a color from the flower palette", () => {
      const garden = createGarden({
        random: () => 0,
      });

      expect(garden.getFlowerColor()).toBe("#EF233C");
    });
  });

  describe("initialize", () => {
    it("initializes garden dimensions", () => {
      const garden = createGarden();

      garden.initialize(800, 500);

      expect(garden.width).toBe(800);
      expect(garden.height).toBe(500);
      expect(garden.isInitialized).toBe(true);
    });

    it("creates at least one plant", () => {
      const garden = createGarden();

      garden.initialize(1, 100);

      expect(garden.plantCount).toBeGreaterThanOrEqual(1);
    });

    it("creates more plants in a wider garden", () => {
      const narrowGarden = createGarden();
      const wideGarden = createGarden();

      narrowGarden.initialize(200, 300);
      wideGarden.initialize(1000, 300);

      expect(wideGarden.plantCount).toBeGreaterThan(
        narrowGarden.plantCount,
      );
    });

    it("creates denser plant arrangements with higher density", () => {
      const sparseGarden = createGarden({
        density: 0.2,
      });

      const denseGarden = createGarden({
        density: 1,
      });

      sparseGarden.initialize(800, 300);
      denseGarden.initialize(800, 300);

      expect(denseGarden.plantCount).toBeGreaterThan(
        sparseGarden.plantCount,
      );
    });

    it("resets elapsed time during initialization", () => {
      const garden = createGarden();

      garden.elapsedTime = 10;
      garden.initialize(800, 500);

      expect(garden.elapsedTime).toBe(0);
    });

    it("resets existing plants when initialized again", () => {
      const garden = createGarden();

      garden.initialize(800, 500);

      const previousCount = garden.plantCount;

      garden.initialize(400, 300);

      expect(garden.width).toBe(400);
      expect(garden.height).toBe(300);
      expect(garden.plantCount).toBeLessThan(previousCount);
    });

    it("rejects invalid garden dimensions", () => {
      const garden = createGarden();

      for (const [width, height] of [
        [0, 100],
        [100, 0],
        [-1, 100],
        [100, -1],
        [NaN, 100],
        [100, Infinity],
      ]) {
        expect(() =>
          garden.initialize(width, height),
        ).toThrow(RangeError);
      }
    });

    it("places a single plant at the horizontal center", () => {
      const garden = createGarden({
        density: 0.7,
      });

      garden.initialize(1, 200);

      expect(garden.plants[0].x).toBe(0.5);
    });

    it("keeps plant positions within garden boundaries", () => {
      const garden = createGarden();

      garden.initialize(800, 400);

      for (const plant of garden.plants) {
        expect(plant.x).toBeGreaterThanOrEqual(3);
        expect(plant.x).toBeLessThanOrEqual(797);
      }
    });

    it("initializes plants with zero growth", () => {
      const garden = createGarden();

      garden.initialize(800, 400);

      for (const plant of garden.plants) {
        expect(plant.growth).toBe(0);
        expect(plant.height).toBe(0);
        expect(plant.leavesProgress).toBe(0);
      }
    });

    it("generates target heights within the configured variation", () => {
      const garden = createGarden({
        maxHeight: 100,
      });

      garden.initialize(800, 400);

      for (const plant of garden.plants) {
        expect(plant.targetHeight).toBeGreaterThanOrEqual(45);
        expect(plant.targetHeight).toBeLessThanOrEqual(100);
      }
    });

    it("creates flowers for every plant when probability is one", () => {
      const garden = createGarden({
        flowerProbability: 1,
      });

      garden.initialize(800, 400);

      expect(garden.plants.every((plant) => plant.flower)).toBe(true);
    });

    it("creates no flowers when probability is zero", () => {
      const garden = createGarden({
        flowerProbability: 0,
      });

      garden.initialize(800, 400);

      expect(garden.plants.every((plant) => !plant.flower)).toBe(true);
    });

    it("assigns flower types and colors to flowering plants", () => {
      const garden = createGarden({
        flowerProbability: 1,
      });

      garden.initialize(800, 400);

      const validTypes = [
        "tulip",
        "cosmos",
        "daisy",
        "marigold",
        "poppy",
        "bellflower",
      ];

      for (const plant of garden.plants) {
        expect(validTypes).toContain(plant.flowerType);
        expect(plant.flowerColor).toBeTypeOf("string");
      }
    });

    it("leaves flower type and color null for plants without flowers", () => {
      const garden = createGarden({
        flowerProbability: 0,
      });

      garden.initialize(800, 400);

      for (const plant of garden.plants) {
        expect(plant.flowerType).toBeNull();
        expect(plant.flowerColor).toBeNull();
      }
    });

    it("initializes flower lifecycle progress to zero", () => {
      const garden = createGarden({
        flowerProbability: 1,
      });

      garden.initialize(800, 400);

      for (const plant of garden.plants) {
        expect(plant.budProgress).toBe(0);
        expect(plant.flowerBloom).toBe(0);
      }
    });
  });

  describe("enter and leave", () => {
    it("activates an initialized garden", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();

      expect(garden.isActive).toBe(true);
    });

    it("does not activate before dimensions are available", () => {
      const garden = createGarden();

      garden.enter();

      expect(garden.isActive).toBe(false);
      expect(garden.isInitialized).toBe(false);
    });

    it("initializes using stored dimensions when entering an uninitialized garden", () => {
      const garden = createGarden();

      garden.width = 800;
      garden.height = 400;

      garden.enter();

      expect(garden.isInitialized).toBe(true);
      expect(garden.isActive).toBe(true);
      expect(garden.plantCount).toBeGreaterThan(0);
    });

    it("deactivates the garden when leaving", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();
      garden.leave();

      expect(garden.isActive).toBe(false);
    });

    it("does not activate a destroyed garden", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.destroy();
      garden.enter();

      expect(garden.isActive).toBe(false);
      expect(garden.isInitialized).toBe(false);
    });
  });

  describe("update", () => {
    it("does not update when the garden is inactive", () => {
      const garden = createGarden();

      garden.initialize(800, 400);

      const plant = garden.plants[0];
      const previousGrowth = plant.growth;

      garden.update(1);

      expect(plant.growth).toBe(previousGrowth);
      expect(garden.elapsedTime).toBe(0);
    });

    it("does not update before initialization", () => {
      const garden = createGarden();

      garden.active = true;
      garden.update(1);

      expect(garden.elapsedTime).toBe(0);
    });

    it("does not update after destruction", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();
      garden.destroy();

      garden.update(1);

      expect(garden.elapsedTime).toBe(0);
      expect(garden.plantCount).toBe(0);
    });

    it("ignores invalid or non-positive delta time", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();

      for (const deltaTime of [0, -1, NaN, Infinity]) {
        garden.update(deltaTime);
      }

      expect(garden.elapsedTime).toBe(0);
    });

    it("advances elapsed time while active", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();
      garden.update(0.05);

      expect(garden.elapsedTime).toBeCloseTo(0.05);
    });

    it("caps elapsed time per update to 0.1 seconds", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();
      garden.update(1);

      expect(garden.elapsedTime).toBeCloseTo(0.1);
    });

    it("updates every plant while active", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();

      garden.plants.forEach((plant) => {
        plant.growthDelay = 0;
        plant.growthDuration = 1;
      });

      garden.update(0.1);

      expect(
        garden.plants.some((plant) => plant.growth > 0),
      ).toBe(true);
    });
  });

  describe("plant growth", () => {
    it("delays growth until the individual growth delay has passed", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growthDelay: 1,
      });

      garden.updatePlant(plant, 0.5);

      expect(plant.growthElapsed).toBe(0.5);
      expect(plant.growth).toBe(0);
      expect(plant.height).toBe(0);
    });

    it("starts growing after the delay", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growthDelay: 0.5,
        growthDuration: 2,
      });

      garden.updatePlant(plant, 1);

      expect(plant.growth).toBeGreaterThan(0);
      expect(plant.height).toBeGreaterThan(0);
    });

    it("calculates stem height from growth progress", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growthDuration: 4,
      });

      garden.updatePlant(plant, 2);

      expect(plant.height).toBeCloseTo(
        plant.targetHeight * plant.growth,
      );
    });

    it("does not exceed target height", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growthDuration: 1,
      });

      garden.updatePlant(plant, 10);

      expect(plant.growth).toBe(1);
      expect(plant.height).toBe(plant.targetHeight);
    });

    it("unfolds leaves as the plant grows", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growthDuration: 2,
      });

      garden.updatePlant(plant, 1);

      expect(plant.leavesProgress).toBeGreaterThan(0);
    });

    it("completes leaf unfolding at full growth", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growthDuration: 1,
      });

      garden.updatePlant(plant, 10);

      expect(plant.leavesProgress).toBe(1);
    });

    it("updates flower lifecycle during stem growth", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growthDuration: 1,
        bloomStart: 0.75,
      });

      garden.updatePlant(plant, 10);

      expect(plant.budProgress).toBe(1);
      expect(plant.flowerBloom).toBe(1);
    });

    it("does not grow a plant again after growth is complete", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growth: 1,
        height: 40,
      });

      garden.updatePlant(plant, 1);

      expect(plant.growth).toBe(1);
      expect(plant.height).toBe(40);
    });

    it("updates the flower after stem growth is complete", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growth: 1,
        budProgress: 0,
        flowerBloom: 0,
      });

      garden.updatePlant(plant, 0.1);

      expect(plant.budProgress).toBe(1);
      expect(plant.flowerBloom).toBe(1);
    });
  });

  describe("flower lifecycle", () => {
    it("does nothing for plants without flowers", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        flower: false,
        budProgress: 0,
        flowerBloom: 0,
      });

      garden.updateFlower(plant);

      expect(plant.budProgress).toBe(0);
      expect(plant.flowerBloom).toBe(0);
    });

    it("starts bud formation as growth passes the bud threshold", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growth: 0.6,
      });

      garden.updateFlower(plant);

      expect(plant.budProgress).toBeGreaterThan(0);
    });

    it("completes bud formation at the expected growth threshold", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growth: 0.8,
      });

      garden.updateFlower(plant);

      expect(plant.budProgress).toBe(1);
    });

    it("does not open petals before bloomStart", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growth: 0.7,
        bloomStart: 0.8,
      });

      garden.updateFlower(plant);

      expect(plant.flowerBloom).toBe(0);
    });

    it("opens flower petals after bloomStart", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growth: 0.9,
        bloomStart: 0.8,
      });

      garden.updateFlower(plant);

      expect(plant.flowerBloom).toBeGreaterThan(0);
    });

    it("completes flower blooming at full growth", () => {
      const garden = createGarden();

      const plant = createGrowingPlant({
        growth: 1,
        bloomStart: 0.8,
      });

      garden.updateFlower(plant);

      expect(plant.flowerBloom).toBe(1);
    });
  });

  describe("resize", () => {
    it("updates garden dimensions", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.resize(1200, 600);

      expect(garden.width).toBe(1200);
      expect(garden.height).toBe(600);
    });

    it("scales plant horizontal positions when width changes", () => {
      const garden = createGarden();

      garden.initialize(800, 400);

      const originalPositions = garden.plants.map(
        (plant) => plant.x,
      );

      garden.resize(1600, 600);

      garden.plants.forEach((plant, index) => {
        expect(plant.x).toBeCloseTo(originalPositions[index] * 2);
      });
    });

    it("does not change plant positions when width stays the same", () => {
      const garden = createGarden();

      garden.initialize(800, 400);

      const originalPositions = garden.plants.map(
        (plant) => plant.x,
      );

      garden.resize(800, 600);

      garden.plants.forEach((plant, index) => {
        expect(plant.x).toBe(originalPositions[index]);
      });
    });

    it("does not resize an uninitialized garden's plants", () => {
      const garden = createGarden();

      garden.resize(800, 400);

      expect(garden.width).toBe(800);
      expect(garden.height).toBe(400);
      expect(garden.plantCount).toBe(0);
    });

    it("ignores invalid dimensions", () => {
      const garden = createGarden();

      garden.initialize(800, 400);

      garden.resize(0, 100);
      garden.resize(100, -1);
      garden.resize(NaN, 100);
      garden.resize(100, Infinity);

      expect(garden.width).toBe(800);
      expect(garden.height).toBe(400);
    });

    it("does nothing after destruction", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.destroy();

      garden.resize(1200, 600);

      expect(garden.width).toBe(800);
      expect(garden.height).toBe(400);
    });
  });

  describe("configuration setters", () => {
    it("updates growth speed", () => {
      const garden = createGarden();

      garden.setGrowthSpeed(2.5);

      expect(garden.growthSpeed).toBe(2.5);
    });

    it("rejects invalid growth speed", () => {
      const garden = createGarden();

      for (const value of [0, -1, NaN, Infinity]) {
        expect(() =>
          garden.setGrowthSpeed(value),
        ).toThrow(RangeError);
      }
    });

    it("updates maximum height and scales existing plants", () => {
      const garden = createGarden({
        maxHeight: 40,
      });

      garden.initialize(800, 400);

      const plant = garden.plants[0];
      const originalTarget = plant.targetHeight;

      garden.setMaxHeight(80);

      expect(plant.targetHeight).toBeCloseTo(originalTarget * 2);
      expect(garden.maxHeight).toBe(80);
    });

    it("preserves plant growth progress when maximum height changes", () => {
      const garden = createGarden({
        maxHeight: 40,
      });

      garden.initialize(800, 400);

      const plant = garden.plants[0];

      plant.growth = 0.5;
      plant.height = plant.targetHeight * 0.5;

      garden.setMaxHeight(80);

      expect(plant.growth).toBeCloseTo(0.5);
      expect(plant.height / plant.targetHeight).toBeCloseTo(0.5);
    });

    it("rejects invalid maximum height", () => {
      const garden = createGarden();

      for (const value of [0, -1, NaN, Infinity]) {
        expect(() =>
          garden.setMaxHeight(value),
        ).toThrow(RangeError);
      }
    });

    it("updates density", () => {
      const garden = createGarden();

      garden.setDensity(0.4);

      expect(garden.density).toBe(0.4);
    });

    it("rejects invalid density", () => {
      const garden = createGarden();

      for (const value of [0, -1, 1.1, NaN]) {
        expect(() =>
          garden.setDensity(value),
        ).toThrow(RangeError);
      }
    });

    it("updates flower probability", () => {
      const garden = createGarden();

      garden.setFlowerProbability(0.25);

      expect(garden.flowerProbability).toBe(0.25);
    });

    it("rejects invalid flower probability", () => {
      const garden = createGarden();

      for (const value of [-0.1, 1.1, NaN, Infinity]) {
        expect(() =>
          garden.setFlowerProbability(value),
        ).toThrow(RangeError);
      }
    });
  });

  describe("destroy", () => {
    it("deactivates the garden", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();
      garden.destroy();

      expect(garden.isActive).toBe(false);
    });

    it("marks the garden as destroyed", () => {
      const garden = createGarden();

      garden.destroy();

      expect(garden.destroyed).toBe(true);
    });

    it("clears all plants", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.destroy();

      expect(garden.plants).toEqual([]);
      expect(garden.plantCount).toBe(0);
    });

    it("resets initialization state", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.destroy();

      expect(garden.isInitialized).toBe(false);
    });

    it("resets elapsed time", () => {
      const garden = createGarden();

      garden.initialize(800, 400);
      garden.enter();
      garden.update(0.1);
      garden.destroy();

      expect(garden.elapsedTime).toBe(0);
    });

    it("does not allow initialization after destruction", () => {
      const garden = createGarden();

      garden.destroy();

      expect(() =>
        garden.initialize(800, 400),
      ).toThrow("Cannot initialize a destroyed SpringGarden");
    });
  });
});
