import { describe, it, expect } from "vitest";
import { Particle } from "../src/core/Particle.js";

describe("Particle", () => {
  it("should initialize with default values", () => {
    const particle = new Particle();

    expect(particle.x).toBe(0);
    expect(particle.y).toBe(0);
    expect(particle.size).toBe(5);
    expect(particle.opacity).toBe(1);
  });

  it("should initialize custom properties", () => {
    const particle = new Particle({
      x: 100,
      y: 200,
      vx: 50,
      vy: 30
    });

    expect(particle.x).toBe(100);
    expect(particle.y).toBe(200);
    expect(particle.vx).toBe(50);
    expect(particle.vy).toBe(30);
  });

  it("should update position based on deltaTime", () => {
    const particle = new Particle({
      x: 100,
      y: 100,
      vx: 50,
      vy: 20
    });

    particle.update(0.5);

    expect(particle.x).toBe(125);
    expect(particle.y).toBe(110);
  });

  it("should update rotation", () => {
    const particle = new Particle({
      rotation: 0,
      rotationSpeed: 2
    });

    particle.update(0.5);

    expect(particle.rotation).toBe(1);
  });

  it("should decrease particle lifetime", () => {
    const particle = new Particle({
      life: 5,
      maxLife: 5
    });

    particle.update(2);

    expect(particle.life).toBe(3);
    expect(particle.isAlive).toBe(true);
  });

  it("should mark expired particles as dead", () => {
    const particle = new Particle({ life: 1 });

    particle.update(2);

    expect(particle.life).toBe(0);
    expect(particle.isAlive).toBe(false);
  });
});