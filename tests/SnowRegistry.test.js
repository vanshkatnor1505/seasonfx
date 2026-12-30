import { describe, it, expect, vi, beforeEach } from "vitest";
import { SnowRegistry } from "../src/seasons/SnowRegistry.js";

function createElement({
  left = 100,
  top = 200,
  width = 300,
  height = 150,
} = {}) {
  return {
    isConnected: true,
    getBoundingClientRect: vi.fn(() => ({
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
    })),
  };
}

describe("SnowRegistry", () => {
  let registry;
  let element;

  beforeEach(() => {
    registry = new SnowRegistry();
    element = createElement();
  });

  it("validates maximum surfaces", () => {
    expect(
      () =>
        new SnowRegistry({
          maxSurfaces: 0,
        }),
    ).toThrow();
  });

  it("registers a surface", () => {
    const id = registry.register(element);

    expect(id).toBe(1);
    expect(registry.size).toBe(1);
  });

  it("stores surface configuration", () => {
    const id = registry.register(element, {
      maxHeight: 30,
      accumulation: 0.5,
      meltOnHover: false,
    });

    const surface = registry.getSurface(id);

    expect(surface.accumulator.maxHeight).toBe(30);
    expect(surface.accumulator.accumulation).toBe(0.5);
    expect(surface.meltOnHover).toBe(false);
  });

  it("rejects invalid elements", () => {
    expect(() => registry.register(null)).toThrow();
    expect(() => registry.register({})).toThrow();
  });

  it("rejects invalid surface dimensions", () => {
    const invalid = createElement({
      width: 0,
    });

    expect(() => registry.register(invalid)).toThrow();
  });

  it("enforces maximum registered surfaces", () => {
    const limited = new SnowRegistry({
      maxSurfaces: 1,
    });

    limited.register(element);

    expect(() => limited.register(createElement())).toThrow();
  });

  it("unregisters a surface", () => {
    const id = registry.register(element);

    expect(registry.unregister(id)).toBe(true);
    expect(registry.size).toBe(0);
  });

  it("returns false when unregistering unknown surfaces", () => {
    expect(registry.unregister(999)).toBe(false);
  });

  it("retrieves registered surfaces", () => {
    const id = registry.register(element);

    expect(registry.getSurface(id)).not.toBeNull();
    expect(registry.getSurface(999)).toBeNull();
  });

  it("updates surface dimensions", () => {
    const id = registry.register(element);

    element.getBoundingClientRect.mockReturnValue({
      left: 50,
      top: 100,
      right: 450,
      bottom: 300,
      width: 400,
      height: 200,
    });

    expect(registry.updateSurface(id)).toBe(true);
    expect(registry.getSurface(id).bounds.width).toBe(400);
  });

  it("returns false for unknown surface updates", () => {
    expect(registry.updateSurface(999)).toBe(false);
  });

  it("removes disconnected surfaces during updateAll", () => {
    registry.register(element);

    element.isConnected = false;
    registry.updateAll();

    expect(registry.size).toBe(0);
  });

  it("detects falling particle collisions", () => {
    registry.register(element);

    const particle = {
      x: 150,
      y: 201,
      size: 4,
    };

    expect(registry.handleParticleCollision(particle, 150, 199)).toBe(true);
  });

  it("ignores particles that do not cross the surface top", () => {
    registry.register(element);

    expect(
      registry.handleParticleCollision({ x: 150, y: 199, size: 4 }, 150, 198),
    ).toBe(false);
  });

  it("ignores particles outside horizontal bounds", () => {
    registry.register(element);

    expect(
      registry.handleParticleCollision({ x: 50, y: 201, size: 4 }, 50, 199),
    ).toBe(false);
  });

  it("ignores invalid particle positions", () => {
    registry.register(element);

    expect(registry.handleParticleCollision({ x: NaN, y: 201 }, 150, 199)).toBe(
      false,
    );
  });

  it("tracks hover state", () => {
    const id = registry.register(element);

    expect(registry.setHovered(id, true)).toBe(true);
    expect(registry.getSurface(id).isHovered).toBe(true);
  });

  it("melts snow on hovered surfaces", () => {
    const id = registry.register(element);
    const surface = registry.getSurface(id);

    surface.accumulator.addSnow(100, 10);
    const previousDepth = surface.accumulator.maxDepth;

    registry.setHovered(id, true);
    registry.updateMelting(1, 1);

    expect(surface.accumulator.maxDepth).toBeLessThan(previousDepth);
  });

  it("detects diagonal particle collisions using the crossing position", () => {
    registry.register(element);

    const particle = {
      x: 250,
      y: 210,
      size: 4,
    };

    expect(registry.handleParticleCollision(particle, 50, 190)).toBe(true);

    const surface = registry.getSurface(1);

    expect(surface.accumulator.maxDepth).toBeGreaterThan(0);
  });

  it("accounts for particle radius when detecting collisions", () => {
    registry.register(element);

    const particle = {
      x: 150,
      y: 198,
      size: 4,
    };

    expect(registry.handleParticleCollision(particle, 150, 195)).toBe(true);
  });

  it("ignores particles moving upward", () => {
    registry.register(element);

    expect(
      registry.handleParticleCollision({ x: 150, y: 190, size: 4 }, 150, 210),
    ).toBe(false);
  });

  it("selects the first surface encountered", () => {
    const upper = createElement({
      top: 150,
    });

    const lower = createElement({
      top: 200,
    });

    const upperId = registry.register(upper);
    registry.register(lower);

    const particle = {
      x: 150,
      y: 210,
      size: 2,
    };

    expect(registry.handleParticleCollision(particle, 150, 140)).toBe(true);

    const upperSurface = registry.getSurface(upperId);

    expect(upperSurface.accumulator.maxDepth).toBeGreaterThan(0);
  });

  it("ignores particles that do not cross any surface", () => {
    registry.register(element);

    expect(
      registry.handleParticleCollision({ x: 150, y: 190, size: 2 }, 150, 180),
    ).toBe(false);
  });

  it("does not melt surfaces without hover", () => {
    const id = registry.register(element);
    const surface = registry.getSurface(id);

    surface.accumulator.addSnow(100, 10);
    const previousDepth = surface.accumulator.maxDepth;

    registry.updateMelting(1, 1);

    expect(surface.accumulator.maxDepth).toBe(previousDepth);
  });

  it("clears all registered surfaces", () => {
    registry.register(element);
    registry.register(createElement());

    registry.clear();

    expect(registry.size).toBe(0);
  });

  it("validates collision input", () => {
    registry.register(element);

    expect(registry.handleParticleCollision(null, 0, 0)).toBe(false);
  });
});
