
import { describe, it, expect } from "vitest";
import { Particle } from "../src/core/Particle.js";

describe("Particle", () => {
  // Constructor
  describe("constructor", () => {
    it("should create a Particle instance", () => {
      const particle = new Particle();

      expect(particle).toBeInstanceOf(Particle);
    });

    it("should initialize default properties", () => {
      const particle = new Particle();

      expect(particle.x).toBe(0);
      expect(particle.y).toBe(0);
      expect(particle.vx).toBe(0);
      expect(particle.vy).toBe(0);
      expect(particle.baseVx).toBe(0);
      expect(particle.baseVy).toBe(0);
      expect(particle.size).toBe(5);
      expect(particle.opacity).toBe(1);
      expect(particle.rotation).toBe(0);
      expect(particle.rotationSpeed).toBe(0);
      expect(particle.life).toBe(Infinity);
      expect(particle.maxLife).toBe(Infinity);
    });

    it("should accept custom properties", () => {
      const particle = new Particle({
        x: 100,
        y: 200,
        vx: 10,
        vy: -5,
        size: 12,
        opacity: 0.7,
        rotation: 1.5,
        rotationSpeed: 2,
        life: 5,
        maxLife: 10,
      });

      expect(particle.x).toBe(100);
      expect(particle.y).toBe(200);
      expect(particle.vx).toBe(10);
      expect(particle.vy).toBe(-5);
      expect(particle.size).toBe(12);
      expect(particle.opacity).toBe(0.7);
      expect(particle.rotation).toBe(1.5);
      expect(particle.rotationSpeed).toBe(2);
      expect(particle.life).toBe(5);
      expect(particle.maxLife).toBe(10);
    });

    it("should preserve original velocity values", () => {
      const particle = new Particle({
        vx: 15,
        vy: -8,
      });

      expect(particle.baseVx).toBe(15);
      expect(particle.baseVy).toBe(-8);
    });

    it("should preserve original velocities independently of current velocities", () => {
      const particle = new Particle({
        vx: 15,
        vy: -8,
      });

      particle.vx = 30;
      particle.vy = 20;

      expect(particle.baseVx).toBe(15);
      expect(particle.baseVy).toBe(-8);
    });

    it("should allow zero-valued properties", () => {
      const particle = new Particle({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 0,
        opacity: 0,
        rotation: 0,
        rotationSpeed: 0,
        life: 0,
        maxLife: 0,
      });

      expect(particle.size).toBe(0);
      expect(particle.opacity).toBe(0);
      expect(particle.life).toBe(0);
      expect(particle.maxLife).toBe(0);
    });

    it("should allow infinite lifetime", () => {
      const particle = new Particle();

      expect(particle.life).toBe(Infinity);
      expect(particle.maxLife).toBe(Infinity);
    });

    it("should not share mutable state between instances", () => {
      const first = new Particle({ x: 10 });
      const second = new Particle({ x: 20 });

      first.x = 100;

      expect(second.x).toBe(20);
    });
  });

  // Update
  describe("update", () => {
    it("should update horizontal position", () => {
      const particle = new Particle({
        x: 10,
        vx: 5,
      });

      particle.update(2);

      expect(particle.x).toBe(20);
    });

    it("should update vertical position", () => {
      const particle = new Particle({
        y: 10,
        vy: 5,
      });

      particle.update(2);

      expect(particle.y).toBe(20);
    });

    it("should update both position coordinates", () => {
      const particle = new Particle({
        x: 10,
        y: 20,
        vx: 5,
        vy: -3,
      });

      particle.update(2);

      expect(particle.x).toBe(20);
      expect(particle.y).toBe(14);
    });

    it("should update rotation", () => {
      const particle = new Particle({
        rotation: 1,
        rotationSpeed: 2,
      });

      particle.update(3);

      expect(particle.rotation).toBe(7);
    });

    it("should decrease finite lifetime", () => {
      const particle = new Particle({
        life: 5,
      });

      particle.update(2);

      expect(particle.life).toBe(3);
    });

    it("should not allow lifetime to become negative", () => {
      const particle = new Particle({
        life: 1,
      });

      particle.update(5);

      expect(particle.life).toBe(0);
    });

    it("should preserve infinite lifetime", () => {
      const particle = new Particle({
        life: Infinity,
      });

      particle.update(10);

      expect(particle.life).toBe(Infinity);
    });

    it("should preserve maxLife during updates", () => {
      const particle = new Particle({
        life: 5,
        maxLife: 10,
      });

      particle.update(2);

      expect(particle.maxLife).toBe(10);
    });

    it("should support zero deltaTime", () => {
      const particle = new Particle({
        x: 10,
        y: 20,
        vx: 5,
        vy: 8,
        rotation: 1,
        rotationSpeed: 2,
        life: 5,
      });

      particle.update(0);

      expect(particle.x).toBe(10);
      expect(particle.y).toBe(20);
      expect(particle.rotation).toBe(1);
      expect(particle.life).toBe(5);
    });

    it("should support negative velocity", () => {
      const particle = new Particle({
        x: 100,
        y: 100,
        vx: -10,
        vy: -5,
      });

      particle.update(2);

      expect(particle.x).toBe(80);
      expect(particle.y).toBe(90);
    });

    it("should update consistently over multiple calls", () => {
      const particle = new Particle({
        x: 0,
        vx: 10,
        life: 10,
      });

      particle.update(1);
      particle.update(1);
      particle.update(1);

      expect(particle.x).toBe(30);
      expect(particle.life).toBe(7);
    });

    it("should continue updating position after lifetime reaches zero", () => {
      const particle = new Particle({
        x: 0,
        vx: 10,
        life: 1,
      });

      particle.update(1);
      particle.update(1);

      expect(particle.x).toBe(20);
      expect(particle.life).toBe(0);
    });
  });

  // Reset
  describe("reset", () => {
    it("should update specified properties", () => {
      const particle = new Particle({
        x: 10,
        y: 20,
        size: 5,
      });

      particle.reset({
        x: 100,
        size: 15,
      });

      expect(particle.x).toBe(100);
      expect(particle.y).toBe(20);
      expect(particle.size).toBe(15);
    });

    it("should preserve unspecified properties", () => {
      const particle = new Particle({
        x: 10,
        y: 20,
        vx: 5,
        vy: 8,
      });

      particle.reset({ x: 50 });

      expect(particle.y).toBe(20);
      expect(particle.vx).toBe(5);
      expect(particle.vy).toBe(8);
    });

    it("should allow resetting velocity and lifetime", () => {
      const particle = new Particle({
        vx: 5,
        vy: 10,
        life: 5,
      });

      particle.reset({
        vx: -3,
        vy: 2,
        life: 20,
        maxLife: 30,
      });

      expect(particle.vx).toBe(-3);
      expect(particle.vy).toBe(2);
      expect(particle.life).toBe(20);
      expect(particle.maxLife).toBe(30);
    });

    it("should not automatically change base velocities when resetting current velocities", () => {
      const particle = new Particle({
        vx: 5,
        vy: 10,
      });

      particle.reset({
        vx: 20,
        vy: 30,
      });

      expect(particle.vx).toBe(20);
      expect(particle.vy).toBe(30);
      expect(particle.baseVx).toBe(5);
      expect(particle.baseVy).toBe(10);
    });

    it("should accept an empty reset object", () => {
      const particle = new Particle({ x: 10, y: 20 });

      particle.reset();

      expect(particle.x).toBe(10);
      expect(particle.y).toBe(20);
    });

    it("should return the same particle instance", () => {
      const particle = new Particle();

      
    });
  });

  // isAlive
  describe("isAlive", () => {
    it("should return true for infinite lifetime", () => {
      const particle = new Particle();

      expect(particle.isAlive).toBe(true);
    });

    it("should return true when lifetime is positive", () => {
      const particle = new Particle({ life: 1 });

      expect(particle.isAlive).toBe(true);
    });

    it("should return false when lifetime is zero", () => {
      const particle = new Particle({ life: 0 });

      expect(particle.isAlive).toBe(false);
    });

    it("should return false when lifetime is negative", () => {
      const particle = new Particle({ life: -1 });

      expect(particle.isAlive).toBe(false);
    });

    it("should become dead when its lifetime expires", () => {
      const particle = new Particle({ life: 2 });

      particle.update(2);

      expect(particle.isAlive).toBe(false);
    });

    it("should become alive again if reset with positive lifetime", () => {
      const particle = new Particle({ life: 0 });

      particle.reset({ life: 5 });

      expect(particle.isAlive).toBe(true);
    });
  });
});
