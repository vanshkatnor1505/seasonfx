
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SnowRegistry } from "../src/seasons/SnowRegistry.js";

function createElement({
  left = 100,
  top = 100,
  width = 200,
  height = 100,
  isConnected = true,
} = {}) {
  return {
    isConnected,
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

  beforeEach(() => {
    registry = new SnowRegistry();
  });

  describe("constructor", () => {
    it("initializes with default configuration", () => {
      expect(registry.maxSurfaces).toBe(100);
      expect(registry.maxHeight).toBe(18);
      expect(registry.accumulation).toBe(0.8);
      expect(registry.resolution).toBe(4);
      expect(registry.size).toBe(0);
    });

    it("accepts custom configuration", () => {
      const customRegistry = new SnowRegistry({
        maxSurfaces: 20,
        maxHeight: 30,
        accumulation: 0.5,
        resolution: 8,
      });

      expect(customRegistry.maxSurfaces).toBe(20);
      expect(customRegistry.maxHeight).toBe(30);
      expect(customRegistry.accumulation).toBe(0.5);
      expect(customRegistry.resolution).toBe(8);
    });

    it("rejects a non-positive maxSurfaces value", () => {
      for (const maxSurfaces of [0, -1, 1.5, NaN, Infinity]) {
        expect(
          () => new SnowRegistry({ maxSurfaces }),
        ).toThrow(RangeError);
      }
    });
  });

  describe("register", () => {
    it("registers a valid surface", () => {
      const element = createElement();

      const id = registry.register(element);

      expect(id).toBe(1);
      expect(registry.size).toBe(1);
      expect(registry.getSurface(id).element).toBe(element);
    });

    it("assigns unique incremental IDs", () => {
      const firstId = registry.register(createElement());
      const secondId = registry.register(createElement());

      expect(firstId).toBe(1);
      expect(secondId).toBe(2);
    });

    it("creates an accumulator using surface width", () => {
      const id = registry.register(
        createElement({ width: 240 }),
      );

      const surface = registry.getSurface(id);

      expect(surface.accumulator.width).toBe(240);
    });

    it("uses registry-level accumulator configuration", () => {
      const customRegistry = new SnowRegistry({
        maxHeight: 25,
        accumulation: 0.4,
        resolution: 8,
      });

      const id = customRegistry.register(createElement());

      const accumulator = customRegistry.getSurface(id).accumulator;

      expect(accumulator.maxHeight).toBe(25);
      expect(accumulator.accumulation).toBe(0.4);
      expect(accumulator.resolution).toBe(8);
    });

    it("allows per-surface accumulator configuration", () => {
      const id = registry.register(createElement(), {
        maxHeight: 30,
        accumulation: 0.5,
        resolution: 10,
      });

      const accumulator = registry.getSurface(id).accumulator;

      expect(accumulator.maxHeight).toBe(30);
      expect(accumulator.accumulation).toBe(0.5);
      expect(accumulator.resolution).toBe(10);
    });

    it("stores surface bounds", () => {
      const id = registry.register(
        createElement({
          left: 50,
          top: 80,
          width: 300,
          height: 150,
        }),
      );

      expect(registry.getSurface(id).bounds).toEqual({
        left: 50,
        right: 350,
        top: 80,
        bottom: 230,
        width: 300,
        height: 150,
      });
    });

    it("uses default hover settings", () => {
      const id = registry.register(createElement());

      const surface = registry.getSurface(id);

      expect(surface.meltOnHover).toBe(true);
      expect(surface.isHovered).toBe(false);
      expect(surface.onChange).toBeNull();
    });

    it("supports custom hover settings", () => {
      const id = registry.register(createElement(), {
        meltOnHover: false,
      });

      expect(registry.getSurface(id).meltOnHover).toBe(false);
    });

    it("notifies onChange after registration", () => {
      const onChange = vi.fn();

      const id = registry.register(createElement(), {
        onChange,
      });

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(
        registry.getSurface(id).accumulator,
      );
    });

    it("rejects an invalid element", () => {
      expect(() => registry.register(null)).toThrow(TypeError);
      expect(() => registry.register({})).toThrow(TypeError);
      expect(() =>
        registry.register({ getBoundingClientRect: "invalid" }),
      ).toThrow(TypeError);
    });

    it("rejects invalid surface dimensions", () => {
      const invalidDimensions = [
        { width: 0, height: 100 },
        { width: -1, height: 100 },
        { width: 100, height: 0 },
        { width: 100, height: -1 },
        { width: NaN, height: 100 },
        { width: 100, height: Infinity },
      ];

      for (const dimensions of invalidDimensions) {
        expect(() =>
          registry.register(createElement(dimensions)),
        ).toThrow(RangeError);
      }
    });

    it("rejects a non-function onChange callback", () => {
      expect(() =>
        registry.register(createElement(), {
          onChange: "invalid",
        }),
      ).toThrow(TypeError);
    });

    it("enforces the maximum surface limit", () => {
      const limitedRegistry = new SnowRegistry({
        maxSurfaces: 1,
      });

      limitedRegistry.register(createElement());

      expect(() =>
        limitedRegistry.register(createElement()),
      ).toThrow("Maximum registered snow surfaces reached");

      expect(limitedRegistry.size).toBe(1);
    });
  });

  describe("notify", () => {
    it("does nothing when no onChange callback is registered", () => {
      const id = registry.register(createElement());

      expect(() => registry.notify(
        registry.getSurface(id),
      )).not.toThrow();
    });

    it("passes the surface accumulator to onChange", () => {
      const onChange = vi.fn();

      const id = registry.register(createElement(), {
        onChange,
      });

      const surface = registry.getSurface(id);

      registry.notify(surface);

      expect(onChange).toHaveBeenLastCalledWith(
        surface.accumulator,
      );
    });
  });

  describe("unregister", () => {
    it("removes a registered surface", () => {
      const id = registry.register(createElement());

      expect(registry.unregister(id)).toBe(true);
      expect(registry.size).toBe(0);
      expect(registry.getSurface(id)).toBeNull();
    });

    it("clears accumulated snow before removing a surface", () => {
      const id = registry.register(createElement(), {
        accumulation: 1,
      });

      const surface = registry.getSurface(id);

      surface.accumulator.addSnow(50, 10);

      expect(surface.accumulator.isEmpty).toBe(false);

      registry.unregister(id);

      expect(surface.accumulator.isEmpty).toBe(true);
    });

    it("notifies the surface after clearing it", () => {
      const onChange = vi.fn();

      const id = registry.register(createElement(), {
        onChange,
      });

      onChange.mockClear();

      const surface = registry.getSurface(id);

      surface.accumulator.addSnow(50, 10);

      registry.unregister(id);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(surface.accumulator);
      expect(surface.accumulator.isEmpty).toBe(true);
    });

    it("returns false for an unknown ID", () => {
      expect(registry.unregister(999)).toBe(false);
    });
  });

  describe("getSurface", () => {
    it("returns the registered surface", () => {
      const element = createElement();
      const id = registry.register(element);

      expect(registry.getSurface(id).element).toBe(element);
    });

    it("returns null for an unknown ID", () => {
      expect(registry.getSurface(999)).toBeNull();
    });
  });

  describe("updateSurface", () => {
    it("updates surface bounds", () => {
      let bounds = {
        left: 100,
        top: 100,
        right: 300,
        bottom: 200,
        width: 200,
        height: 100,
      };

      const element = {
        getBoundingClientRect: vi.fn(() => bounds),
      };

      const id = registry.register(element);

      bounds = {
        left: 150,
        top: 120,
        right: 450,
        bottom: 270,
        width: 300,
        height: 150,
      };

      expect(registry.updateSurface(id)).toBe(true);

      expect(registry.getSurface(id).bounds).toEqual(bounds);
    });

    it("resizes the accumulator when surface width changes", () => {
      let width = 200;

      const element = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          right: width,
          bottom: 100,
          width,
          height: 100,
        }),
      };

      const id = registry.register(element);

      width = 300;

      registry.updateSurface(id);

      expect(
        registry.getSurface(id).accumulator.width,
      ).toBe(300);
    });

    it("notifies when the surface width changes", () => {
      let width = 200;
      const onChange = vi.fn();

      const element = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          right: width,
          bottom: 100,
          width,
          height: 100,
        }),
      };

      const id = registry.register(element, { onChange });

      onChange.mockClear();
      width = 300;

      registry.updateSurface(id);

      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("does not notify when only position changes", () => {
      let left = 100;
      const onChange = vi.fn();

      const element = {
        getBoundingClientRect: () => ({
          left,
          top: 100,
          right: left + 200,
          bottom: 200,
          width: 200,
          height: 100,
        }),
      };

      const id = registry.register(element, { onChange });

      onChange.mockClear();
      left = 200;

      registry.updateSurface(id);

      expect(onChange).not.toHaveBeenCalled();
    });

    it("returns false for an unknown surface", () => {
      expect(registry.updateSurface(999)).toBe(false);
    });

    it("returns false for invalid updated dimensions", () => {
      let width = 200;

      const element = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          right: width,
          bottom: 100,
          width,
          height: 100,
        }),
      };

      const id = registry.register(element);

      width = 0;

      expect(registry.updateSurface(id)).toBe(false);
      expect(registry.getSurface(id).bounds.width).toBe(200);
    });
  });

  describe("updateAll", () => {
    it("updates all registered surfaces", () => {
      const firstElement = createElement({ width: 200 });
      const secondElement = createElement({ width: 300 });

      const firstId = registry.register(firstElement);
      const secondId = registry.register(secondElement);

      firstElement.getBoundingClientRect.mockReturnValue({
        left: 10,
        top: 20,
        right: 260,
        bottom: 120,
        width: 250,
        height: 100,
      });

      secondElement.getBoundingClientRect.mockReturnValue({
        left: 20,
        top: 30,
        right: 370,
        bottom: 180,
        width: 350,
        height: 150,
      });

      registry.updateAll();

      expect(registry.getSurface(firstId).bounds.width).toBe(250);
      expect(registry.getSurface(secondId).bounds.width).toBe(350);
    });

    it("unregisters disconnected elements", () => {
      const element = createElement({
        isConnected: false,
      });

      const id = registry.register(element);

      registry.updateAll();

      expect(registry.size).toBe(0);
      expect(registry.getSurface(id)).toBeNull();
    });

    it("keeps connected elements registered", () => {
      const element = createElement({
        isConnected: true,
      });

      const id = registry.register(element);

      registry.updateAll();

      expect(registry.getSurface(id)).not.toBeNull();
    });
  });

  describe("handleParticleCollision", () => {
    it("detects a particle crossing a surface from above", () => {
      const onChange = vi.fn();

      const id = registry.register(createElement(), {
        accumulation: 1,
        onChange,
      });

      onChange.mockClear();

      const particle = {
        x: 150,
        y: 120,
        size: 4,
      };

      expect(
        registry.handleParticleCollision(particle, 150, 80),
      ).toBe(true);

      expect(
        registry.getSurface(id).accumulator.isEmpty,
      ).toBe(false);

      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("detects collision using the particle radius", () => {
      const id = registry.register(
        createElement({
          left: 100,
          top: 100,
          width: 200,
        }),
        { accumulation: 1 },
      );

      const particle = {
        x: 150,
        y: 98,
        size: 4,
      };

      expect(
        registry.handleParticleCollision(particle, 150, 90),
      ).toBe(true);

      expect(
        registry.getSurface(id).accumulator.isEmpty,
      ).toBe(false);
    });

    it("ignores particles moving upwards", () => {
      registry.register(createElement());

      const particle = {
        x: 150,
        y: 80,
        size: 4,
      };

      expect(
        registry.handleParticleCollision(particle, 150, 120),
      ).toBe(false);
    });

    it("ignores particles that do not move vertically", () => {
      registry.register(createElement());

      const particle = {
        x: 150,
        y: 100,
        size: 4,
      };

      expect(
        registry.handleParticleCollision(particle, 150, 100),
      ).toBe(false);
    });

    it("ignores particles that never cross a surface", () => {
      registry.register(createElement());

      const particle = {
        x: 150,
        y: 90,
        size: 4,
      };

      expect(
        registry.handleParticleCollision(particle, 150, 80),
      ).toBe(false);
    });

    it("ignores collisions outside horizontal surface bounds", () => {
      registry.register(createElement());

      const particle = {
        x: 400,
        y: 120,
        size: 2,
      };

      expect(
        registry.handleParticleCollision(particle, 400, 80),
      ).toBe(false);
    });

    it("allows a particle radius to overlap the horizontal edge", () => {
      const id = registry.register(createElement(), {
        accumulation: 1,
      });

      const particle = {
        x: 98,
        y: 120,
        size: 4,
      };

      expect(
        registry.handleParticleCollision(particle, 98, 80),
      ).toBe(true);

      expect(
        registry.getSurface(id).accumulator.isEmpty,
      ).toBe(false);
    });

    it("chooses the earliest surface collision", () => {
      const firstId = registry.register(
        createElement({ top: 120 }),
        { accumulation: 1 },
      );

      const secondId = registry.register(
        createElement({ top: 100 }),
        { accumulation: 1 },
      );

      const particle = {
        x: 150,
        y: 140,
        size: 2,
      };

      expect(
        registry.handleParticleCollision(particle, 150, 80),
      ).toBe(true);

      expect(
        registry.getSurface(firstId).accumulator.isEmpty,
      ).toBe(true);

      expect(
        registry.getSurface(secondId).accumulator.isEmpty,
      ).toBe(false);
    });

    it("clamps collision coordinates to the surface width", () => {
      const id = registry.register(
        createElement({
          left: 100,
          top: 100,
          width: 200,
        }),
        { accumulation: 1 },
      );

      const particle = {
        x: 99,
        y: 120,
        size: 4,
      };

      expect(
        registry.handleParticleCollision(particle, 99, 80),
      ).toBe(true);

      expect(
        registry.getSurface(id).accumulator.isEmpty,
      ).toBe(false);
    });

    it("uses a minimum snow contribution for very small particles", () => {
      const id = registry.register(
        createElement(),
        { accumulation: 1 },
      );

      const particle = {
        x: 150,
        y: 120,
        size: 0,
      };

      registry.handleParticleCollision(particle, 150, 80);

      expect(
        registry.getSurface(id).accumulator.maxDepth,
      ).toBeCloseTo(0.5);
    });

    it("treats invalid particle size as zero", () => {
      const id = registry.register(
        createElement(),
        { accumulation: 1 },
      );

      const particle = {
        x: 150,
        y: 120,
        size: NaN,
      };

      expect(
        registry.handleParticleCollision(particle, 150, 80),
      ).toBe(true);

      expect(
        registry.getSurface(id).accumulator.maxDepth,
      ).toBeCloseTo(0.5);
    });

    it("returns false for invalid particle coordinates", () => {
      registry.register(createElement());

      expect(
        registry.handleParticleCollision(
          null,
          150,
          80,
        ),
      ).toBe(false);

      expect(
        registry.handleParticleCollision(
          { x: NaN, y: 120 },
          150,
          80,
        ),
      ).toBe(false);

      expect(
        registry.handleParticleCollision(
          { x: 150, y: Infinity },
          150,
          80,
        ),
      ).toBe(false);
    });

    it("returns false for invalid previous coordinates", () => {
      registry.register(createElement());

      const particle = {
        x: 150,
        y: 120,
      };

      expect(
        registry.handleParticleCollision(
          particle,
          NaN,
          80,
        ),
      ).toBe(false);

      expect(
        registry.handleParticleCollision(
          particle,
          150,
          Infinity,
        ),
      ).toBe(false);
    });

    it("returns false when no surfaces are registered", () => {
      expect(
        registry.handleParticleCollision(
          { x: 150, y: 120 },
          150,
          80,
        ),
      ).toBe(false);
    });
  });

  describe("setHovered", () => {
    it("updates the hover state", () => {
      const id = registry.register(createElement());

      expect(registry.setHovered(id, true)).toBe(true);
      expect(registry.getSurface(id).isHovered).toBe(true);

      registry.setHovered(id, false);

      expect(registry.getSurface(id).isHovered).toBe(false);
    });

    it("converts the supplied value to a boolean", () => {
      const id = registry.register(createElement());

      registry.setHovered(id, 1);

      expect(registry.getSurface(id).isHovered).toBe(true);

      registry.setHovered(id, 0);

      expect(registry.getSurface(id).isHovered).toBe(false);
    });

    it("returns false for an unknown surface", () => {
      expect(registry.setHovered(999, true)).toBe(false);
    });
  });

  describe("updateMelting", () => {
    it("melts snow on hovered surfaces", () => {
      const id = registry.register(
        createElement(),
        { accumulation: 1 },
      );

      const surface = registry.getSurface(id);

      surface.accumulator.addSnow(100, 10);
      registry.setHovered(id, true);

      const previousDepth = surface.accumulator.maxDepth;

      registry.updateMelting(1, 1);

      expect(surface.accumulator.maxDepth).toBeLessThan(
        previousDepth,
      );
    });

    it("does not melt snow on non-hovered surfaces", () => {
      const id = registry.register(
        createElement(),
        { accumulation: 1 },
      );

      const surface = registry.getSurface(id);

      surface.accumulator.addSnow(100, 10);

      const previousProfile = surface.accumulator.getProfile();

      registry.updateMelting(1, 1);

      expect(surface.accumulator.getProfile()).toEqual(
        previousProfile,
      );
    });

    it("does not melt surfaces with meltOnHover disabled", () => {
      const id = registry.register(
        createElement(),
        {
          accumulation: 1,
          meltOnHover: false,
        },
      );

      const surface = registry.getSurface(id);

      surface.accumulator.addSnow(100, 10);
      registry.setHovered(id, true);

      const previousProfile = surface.accumulator.getProfile();

      registry.updateMelting(1, 1);

      expect(surface.accumulator.getProfile()).toEqual(
        previousProfile,
      );
    });

    it("notifies after melting a hovered surface", () => {
      const onChange = vi.fn();

      const id = registry.register(
        createElement(),
        {
          accumulation: 1,
          onChange,
        },
      );

      const surface = registry.getSurface(id);

      surface.accumulator.addSnow(100, 10);
      registry.setHovered(id, true);

      onChange.mockClear();

      registry.updateMelting(1, 1);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(surface.accumulator);
    });

    it("does not notify non-hovered surfaces", () => {
      const onChange = vi.fn();

      registry.register(createElement(), { onChange });

      onChange.mockClear();

      registry.updateMelting(1, 1);

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe("clear", () => {
    it("removes all registered surfaces", () => {
      registry.register(createElement());
      registry.register(createElement());

      registry.clear();

      expect(registry.size).toBe(0);
    });

    it("clears accumulated snow from all surfaces", () => {
      const firstId = registry.register(
        createElement(),
        { accumulation: 1 },
      );

      const secondId = registry.register(
        createElement(),
        { accumulation: 1 },
      );

      const first = registry.getSurface(firstId);
      const second = registry.getSurface(secondId);

      first.accumulator.addSnow(50, 10);
      second.accumulator.addSnow(50, 10);

      registry.clear();

      expect(first.accumulator.isEmpty).toBe(true);
      expect(second.accumulator.isEmpty).toBe(true);
    });

    it("notifies each surface when clearing", () => {
      const firstCallback = vi.fn();
      const secondCallback = vi.fn();

      registry.register(createElement(), {
        onChange: firstCallback,
      });

      registry.register(createElement(), {
        onChange: secondCallback,
      });

      firstCallback.mockClear();
      secondCallback.mockClear();

      registry.clear();

      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(1);
    });

    it("resets the next surface ID", () => {
      registry.register(createElement());
      registry.register(createElement());

      registry.clear();

      const nextId = registry.register(createElement());

      expect(nextId).toBe(1);
    });
  });

  describe("size", () => {
    it("returns the current number of registered surfaces", () => {
      expect(registry.size).toBe(0);

      registry.register(createElement());

      expect(registry.size).toBe(1);

      registry.register(createElement());

      expect(registry.size).toBe(2);
    });
  });
});
