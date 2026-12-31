
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  MonsoonRegistry,
  monsoonRegistry,
} from "../src/seasons/MonsoonRegistry.js";

function createElement({
  left = 100,
  top = 200,
  width = 200,
  height = 100,
  isConnected = true,
} = {}) {
  return {
    isConnected,

    getBoundingClientRect: vi.fn(() => ({
      left,
      right: left + width,
      top,
      bottom: top + height,
      width,
      height,
    })),
  };
}

function createParticle(overrides = {}) {
  return {
    type: "rain",
    x: 150,
    y: 220,
    size: 2,
    opacity: 0.5,
    color: "#FFFFFF",
    motionX: 10,
    motionY: 600,
    depth: 0.8,
    ...overrides,
  };
}

describe("MonsoonRegistry constructor", () => {
  it("creates an empty registry", () => {
    const registry = new MonsoonRegistry();

    expect(registry.size).toBe(0);
    expect(registry.maxSurfaces).toBe(100);
    expect(registry.nextId).toBe(1);
  });

  it("accepts a custom maximum surface count", () => {
    const registry = new MonsoonRegistry({
      maxSurfaces: 5,
    });

    expect(registry.maxSurfaces).toBe(5);
  });

  it("rejects invalid maximum surface counts", () => {
    for (const maxSurfaces of [0, -1, 1.5, NaN, Infinity]) {
      expect(
        () => new MonsoonRegistry({ maxSurfaces }),
      ).toThrow(RangeError);
    }
  });
});

describe("MonsoonRegistry registration", () => {
  let registry;

  beforeEach(() => {
    registry = new MonsoonRegistry();
  });

  it("registers a valid surface", () => {
    const element = createElement();

    const id = registry.register(element);

    expect(id).toBe(1);
    expect(registry.size).toBe(1);
  });

  it("stores surface element and bounds", () => {
    const element = createElement({
      left: 50,
      top: 100,
      width: 300,
      height: 150,
    });

    const id = registry.register(element);
    const surface = registry.getSurface(id);

    expect(surface.element).toBe(element);

    expect(surface.bounds).toEqual({
      left: 50,
      right: 350,
      top: 100,
      bottom: 250,
      width: 300,
      height: 150,
    });
  });

  it("stores the impact callback", () => {
    const onImpact = vi.fn();

    const id = registry.register(
      createElement(),
      { onImpact },
    );

    expect(registry.getSurface(id).onImpact).toBe(onImpact);
  });

  it("defaults surfaces to enabled", () => {
    const id = registry.register(createElement());

    expect(registry.getSurface(id).enabled).toBe(true);
  });

  it("supports initially disabled surfaces", () => {
    const id = registry.register(
      createElement(),
      { enabled: false },
    );

    expect(registry.getSurface(id).enabled).toBe(false);
  });

  it("rejects invalid elements", () => {
    expect(() => registry.register(null)).toThrow(TypeError);
    expect(() => registry.register({})).toThrow(TypeError);
  });

  it("rejects invalid impact callbacks", () => {
    expect(() =>
      registry.register(createElement(), {
        onImpact: "invalid",
      }),
    ).toThrow(TypeError);
  });

  it("rejects invalid surface dimensions", () => {
    const invalidElements = [
      createElement({ width: 0 }),
      createElement({ height: 0 }),
      createElement({ width: -10 }),
      createElement({ height: NaN }),
      createElement({ width: Infinity }),
    ];

    for (const element of invalidElements) {
      expect(() => registry.register(element)).toThrow(
        RangeError,
      );
    }
  });

  it("enforces the maximum surface count", () => {
    const limitedRegistry = new MonsoonRegistry({
      maxSurfaces: 1,
    });

    limitedRegistry.register(createElement());

    expect(() =>
      limitedRegistry.register(createElement()),
    ).toThrow("Maximum registered monsoon surfaces reached");
  });

  it("assigns incrementing IDs", () => {
    const first = registry.register(createElement());
    const second = registry.register(createElement());

    expect(first).toBe(1);
    expect(second).toBe(2);
  });
});

describe("MonsoonRegistry lookup and removal", () => {
  let registry;

  beforeEach(() => {
    registry = new MonsoonRegistry();
  });

  it("returns a registered surface", () => {
    const element = createElement();
    const id = registry.register(element);

    expect(registry.getSurface(id).element).toBe(element);
  });

  it("returns null for an unknown ID", () => {
    expect(registry.getSurface(999)).toBeNull();
  });

  it("unregisters a surface", () => {
    const id = registry.register(createElement());

    expect(registry.unregister(id)).toBe(true);
    expect(registry.size).toBe(0);
  });

  it("returns false when unregistering an unknown ID", () => {
    expect(registry.unregister(999)).toBe(false);
  });

  it("allows a new registration after unregistering", () => {
    const first = registry.register(createElement());

    registry.unregister(first);

    const second = registry.register(createElement());

    expect(second).toBe(2);
    expect(registry.size).toBe(1);
  });
});

describe("MonsoonRegistry bounds updates", () => {
  let registry;

  beforeEach(() => {
    registry = new MonsoonRegistry();
  });

  it("updates bounds for a registered surface", () => {
    let left = 100;
    let top = 200;

    const element = {
      getBoundingClientRect: vi.fn(() => ({
        left,
        right: left + 200,
        top,
        bottom: top + 100,
        width: 200,
        height: 100,
      })),
    };

    const id = registry.register(element);

    left = 300;
    top = 400;

    expect(registry.updateSurface(id)).toBe(true);

    expect(registry.getSurface(id).bounds).toMatchObject({
      left: 300,
      right: 500,
      top: 400,
      bottom: 500,
    });
  });

  it("returns false when updating an unknown surface", () => {
    expect(registry.updateSurface(999)).toBe(false);
  });

  it("does not replace bounds with invalid dimensions", () => {
    let valid = true;

    const element = {
      getBoundingClientRect: vi.fn(() => ({
        left: 100,
        right: 300,
        top: 200,
        bottom: 300,
        width: valid ? 200 : 0,
        height: 100,
      })),
    };

    const id = registry.register(element);
    const originalBounds = registry.getSurface(id).bounds;

    valid = false;

    expect(registry.updateSurface(id)).toBe(false);
    expect(registry.getSurface(id).bounds).toBe(originalBounds);
  });

  it("removes disconnected surfaces during updateAll", () => {
    const element = createElement();

    const id = registry.register(element);

    element.isConnected = false;

    registry.updateAll();

    expect(registry.getSurface(id)).toBeNull();
    expect(registry.size).toBe(0);
  });

  it("updates connected surfaces during updateAll", () => {
    let left = 100;

    const element = {
      isConnected: true,

      getBoundingClientRect: vi.fn(() => ({
        left,
        right: left + 200,
        top: 200,
        bottom: 300,
        width: 200,
        height: 100,
      })),
    };

    const id = registry.register(element);

    left = 250;

    registry.updateAll();

    expect(registry.getSurface(id).bounds.left).toBe(250);
  });
});

describe("MonsoonRegistry collision detection", () => {
  let registry;
  let onImpact;

  beforeEach(() => {
    registry = new MonsoonRegistry();
    onImpact = vi.fn();

    registry.register(
      createElement({
        left: 100,
        top: 200,
        width: 200,
        height: 100,
      }),
      { onImpact },
    );
  });

  it("detects a downward particle crossing a surface", () => {
    const particle = createParticle({
      x: 150,
      y: 220,
    });

    const result = registry.handleParticleCollision(
      particle,
      150,
      180,
    );

    expect(result).toBe(true);
    expect(onImpact).toHaveBeenCalledOnce();
  });

  it("calculates local impact coordinates", () => {
    const particle = createParticle({
      x: 150,
      y: 220,
    });

    registry.handleParticleCollision(
      particle,
      150,
      180,
    );

    expect(onImpact).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 50,
        y: 0,
      }),
    );
  });

  it("passes particle appearance and motion information to the callback", () => {
    const particle = createParticle();

    registry.handleParticleCollision(
      particle,
      150,
      180,
    );

    expect(onImpact).toHaveBeenCalledWith(
      expect.objectContaining({
        size: particle.size,
        opacity: particle.opacity,
        color: particle.color,
        velocityX: particle.motionX,
        velocityY: particle.motionY,
        depth: particle.depth,
        type: particle.type,
        timestamp: expect.any(Number),
      }),
    );
  });

  it("detects collision using interpolated horizontal position", () => {
    const particle = createParticle({
      x: 300,
      y: 220,
      size: 0,
    });

    const result = registry.handleParticleCollision(
      particle,
      0,
      180,
    );

    // The particle crosses the surface at x = 150.
    expect(result).toBe(true);
  });

  it("rejects particles moving upward", () => {
    const particle = createParticle({
      y: 180,
    });

    const result = registry.handleParticleCollision(
      particle,
      150,
      220,
    );

    expect(result).toBe(false);
    expect(onImpact).not.toHaveBeenCalled();
  });

  it("rejects particles that do not cross the top boundary", () => {
    const particle = createParticle({
      y: 190,
    });

    const result = registry.handleParticleCollision(
      particle,
      150,
      180,
    );

    expect(result).toBe(false);
  });

  it("rejects particles outside horizontal surface bounds", () => {
    const particle = createParticle({
      x: 400,
      y: 220,
      size: 1,
    });

    const result = registry.handleParticleCollision(
      particle,
      400,
      180,
    );

    expect(result).toBe(false);
  });

  it("accounts for particle radius near the left edge", () => {
    const particle = createParticle({
      x: 99,
      y: 220,
      size: 2,
    });

    const result = registry.handleParticleCollision(
      particle,
      99,
      180,
    );

    expect(result).toBe(true);
  });

  it("does not collide with disabled surfaces", () => {
    const id = registry.getSurface(1).id;

    registry.setEnabled(id, false);

    const result = registry.handleParticleCollision(
      createParticle(),
      150,
      180,
    );

    expect(result).toBe(false);
    expect(onImpact).not.toHaveBeenCalled();
  });

  it("does not collide with surfaces without an impact callback", () => {
    const noCallbackRegistry = new MonsoonRegistry();

    noCallbackRegistry.register(createElement());

    const result = noCallbackRegistry.handleParticleCollision(
      createParticle(),
      150,
      180,
    );

    expect(result).toBe(false);
  });

  it("returns the earliest collision when multiple surfaces overlap vertically", () => {
    const collisionOrder = [];

    const multipleRegistry = new MonsoonRegistry();

    multipleRegistry.register(
      createElement({
        left: 100,
        top: 250,
        width: 200,
      }),
      {
        onImpact: () => collisionOrder.push("lower"),
      },
    );

    multipleRegistry.register(
      createElement({
        left: 100,
        top: 200,
        width: 200,
      }),
      {
        onImpact: () => collisionOrder.push("upper"),
      },
    );

    const result = multipleRegistry.handleParticleCollision(
      createParticle({
        x: 150,
        y: 280,
      }),
      150,
      180,
    );

    expect(result).toBe(true);
    expect(collisionOrder).toEqual(["upper"]);
  });

  it("returns false for invalid particle coordinates", () => {
    const invalidParticles = [
      null,
      createParticle({ x: NaN }),
      createParticle({ y: Infinity }),
    ];

    for (const particle of invalidParticles) {
      expect(
        registry.handleParticleCollision(
          particle,
          150,
          180,
        ),
      ).toBe(false);
    }

    expect(onImpact).not.toHaveBeenCalled();
  });

  it("returns false for invalid previous coordinates", () => {
    const particle = createParticle();

    expect(
      registry.handleParticleCollision(
        particle,
        NaN,
        180,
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

  it("supports particles without optional visual properties", () => {
    const particle = {
      type: "rain",
      x: 150,
      y: 220,
    };

    const result = registry.handleParticleCollision(
      particle,
      150,
      180,
    );

    expect(result).toBe(true);

    expect(onImpact).toHaveBeenCalledWith(
      expect.objectContaining({
        size: undefined,
        velocityX: 0,
        velocityY: 0,
        depth: 1,
      }),
    );
  });

  it("clamps impact coordinates to surface width", () => {
    const particle = createParticle({
      x: 99,
      y: 220,
      size: 2,
    });

    registry.handleParticleCollision(
      particle,
      99,
      180,
    );

    expect(onImpact).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 0,
      }),
    );
  });
});

describe("MonsoonRegistry enabled state", () => {
  let registry;

  beforeEach(() => {
    registry = new MonsoonRegistry();
  });

  it("disables a registered surface", () => {
    const id = registry.register(createElement());

    expect(registry.setEnabled(id, false)).toBe(true);
    expect(registry.getSurface(id).enabled).toBe(false);
  });

  it("enables a registered surface", () => {
    const id = registry.register(
      createElement(),
      { enabled: false },
    );

    expect(registry.setEnabled(id, true)).toBe(true);
    expect(registry.getSurface(id).enabled).toBe(true);
  });

  it("converts enabled values to booleans", () => {
    const id = registry.register(createElement());

    registry.setEnabled(id, 0);

    expect(registry.getSurface(id).enabled).toBe(false);
  });

  it("returns false for an unknown surface", () => {
    expect(registry.setEnabled(999, true)).toBe(false);
  });
});

describe("MonsoonRegistry clear", () => {
  it("removes all registered surfaces", () => {
    const registry = new MonsoonRegistry();

    registry.register(createElement());
    registry.register(createElement());

    registry.clear();

    expect(registry.size).toBe(0);
  });

  it("resets the next registration ID", () => {
    const registry = new MonsoonRegistry();

    registry.register(createElement());
    registry.register(createElement());

    registry.clear();

    const id = registry.register(createElement());

    expect(id).toBe(1);
  });
});

describe("monsoonRegistry singleton", () => {
  it("exports a MonsoonRegistry instance", () => {
    expect(monsoonRegistry).toBeInstanceOf(MonsoonRegistry);
  });

  it("starts with an empty registry", () => {
    expect(monsoonRegistry.size).toBe(0);
  });
});
