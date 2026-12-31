
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
  AutumnRegistry,
  autumnRegistry,
} from "../src/seasons/AutumnRegistry.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function createElement({
  left = 100,
  top = 200,
  width = 300,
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

function createParticle(overrides = {}) {
  return {
    x: 150,
    y: 220,
    previousX: 150,
    previousY: 180,
    size: 12,
    rotation: 0.5,
    color: "#D97706",
    leafType: "maple",
    opacity: 0.8,
    ...overrides,
  };
}

function registerSurface(registry, options = {}) {
  const element = createElement(options);

  const onLeafLanding = vi.fn();

  const id = registry.register(element, {
    onLeafLanding,
  });

  const surface = {
    id,
    element,
  };

  Object.defineProperty(surface, "onLeafLanding", {
    get: () => registry.getSurface(id).onLeafLanding,
    set: (callback) => {
      registry.getSurface(id).onLeafLanding = callback;
    },
  });

  return surface;
}

// --------------------------------------------------
// CONSTRUCTOR
// --------------------------------------------------

describe("AutumnRegistry constructor", () => {
  it("should initialize with default configuration", () => {
    const registry = new AutumnRegistry();

    expect(registry.maxSurfaces).toBe(100);
    expect(registry.size).toBe(0);
    expect(registry.isEnabled).toBe(true);
    expect(registry.nextId).toBe(1);
    expect(registry.surfaces).toBeInstanceOf(Map);
  });

  it("should support a custom surface limit", () => {
    const registry = new AutumnRegistry({
      maxSurfaces: 5,
    });

    expect(registry.maxSurfaces).toBe(5);
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
  ])("should reject invalid maxSurfaces: %s", (maxSurfaces) => {
    expect(() =>
      new AutumnRegistry({ maxSurfaces })
    ).toThrow(RangeError);
  });
});

// --------------------------------------------------
// REGISTRATION
// --------------------------------------------------

describe("AutumnRegistry register", () => {
  let registry;

  beforeEach(() => {
    registry = new AutumnRegistry();
  });

  it("should register a valid surface", () => {
    const { id } = registerSurface(registry);

    expect(id).toBe(1);
    expect(registry.size).toBe(1);
    expect(registry.getSurface(id)).not.toBeNull();
  });

  it("should store the element and landing callback", () => {
    const { id, element, onLeafLanding } =
      registerSurface(registry);

    const surface = registry.getSurface(id);

    expect(surface.element).toBe(element);
    expect(surface.onLeafLanding).toBe(onLeafLanding);
    expect(surface.enabled).toBe(true);
  });

  it("should calculate bounds during registration", () => {
    const { id } = registerSurface(registry, {
      left: 50,
      top: 100,
      width: 200,
      height: 80,
    });

    expect(registry.getSurface(id).bounds).toEqual({
      left: 50,
      right: 250,
      top: 100,
      bottom: 180,
      width: 200,
      height: 80,
    });
  });

  it("should generate incrementing surface IDs", () => {
    const first = registerSurface(registry);
    const second = registerSurface(registry);
    const third = registerSurface(registry);

    expect(first.id).toBe(1);
    expect(second.id).toBe(2);
    expect(third.id).toBe(3);
  });

  it("should reject an invalid element", () => {
    expect(() =>
      registry.register(null, {
        onLeafLanding: vi.fn(),
      })
    ).toThrow(TypeError);

    expect(() =>
      registry.register({}, {
        onLeafLanding: vi.fn(),
      })
    ).toThrow(TypeError);
  });

  it("should reject a missing landing callback", () => {
    expect(() =>
      registry.register(createElement())
    ).toThrow(TypeError);
  });

  it("should reject a non-function landing callback", () => {
    expect(() =>
      registry.register(createElement(), {
        onLeafLanding: "invalid",
      })
    ).toThrow(TypeError);
  });

  it("should enforce the maximum registered surface count", () => {
    const limitedRegistry = new AutumnRegistry({
      maxSurfaces: 2,
    });

    registerSurface(limitedRegistry);
    registerSurface(limitedRegistry);

    expect(() =>
      registerSurface(limitedRegistry)
    ).toThrow(RangeError);

    expect(limitedRegistry.size).toBe(2);
  });

  it("should preserve the next ID after unregistering a surface", () => {
    const first = registerSurface(registry);

    registry.unregister(first.id);

    const second = registerSurface(registry);

    expect(second.id).toBe(2);
  });
});

// --------------------------------------------------
// UNREGISTER
// --------------------------------------------------

describe("AutumnRegistry unregister", () => {
  let registry;

  beforeEach(() => {
    registry = new AutumnRegistry();
  });

  it("should unregister an existing surface", () => {
    const { id } = registerSurface(registry);

    expect(registry.unregister(id)).toBe(true);
    expect(registry.size).toBe(0);
  });

  it("should return false for an unknown ID", () => {
    expect(registry.unregister(999)).toBe(false);
  });

  it("should not affect other registered surfaces", () => {
    const first = registerSurface(registry);
    const second = registerSurface(registry);

    registry.unregister(first.id);

    expect(registry.getSurface(first.id)).toBeNull();
    expect(registry.getSurface(second.id)).not.toBeNull();
    expect(registry.size).toBe(1);
  });
});

// --------------------------------------------------
// UPDATE SURFACE
// --------------------------------------------------

describe("AutumnRegistry updateSurface", () => {
  let registry;

  beforeEach(() => {
    registry = new AutumnRegistry();
  });

  it("should refresh surface bounds", () => {
    const element = createElement();

    const id = registry.register(element, {
      onLeafLanding: vi.fn(),
    });

    element.getBoundingClientRect.mockReturnValue({
      left: 200,
      right: 500,
      top: 300,
      bottom: 400,
      width: 300,
      height: 100,
    });

    expect(registry.updateSurface(id)).toBe(true);

    expect(registry.getSurface(id).bounds).toEqual({
      left: 200,
      right: 500,
      top: 300,
      bottom: 400,
      width: 300,
      height: 100,
    });
  });

  it("should return false for an unknown surface", () => {
    expect(registry.updateSurface(999)).toBe(false);
  });

  it("should remove disconnected elements", () => {
    const element = createElement();

    const id = registry.register(element, {
      onLeafLanding: vi.fn(),
    });

    element.isConnected = false;

    expect(registry.updateSurface(id)).toBe(false);
    expect(registry.getSurface(id)).toBeNull();
    expect(registry.size).toBe(0);
  });

  it("should clear bounds when dimensions are invalid", () => {
    const element = createElement();

    const id = registry.register(element, {
      onLeafLanding: vi.fn(),
    });

    element.getBoundingClientRect.mockReturnValue({
      left: 100,
      right: 100,
      top: 200,
      bottom: 300,
      width: 0,
      height: 100,
    });

    expect(registry.updateSurface(id)).toBe(false);
    expect(registry.getSurface(id).bounds).toBeNull();
  });

  it("should reject non-finite horizontal bounds", () => {
    const element = createElement();

    const id = registry.register(element, {
      onLeafLanding: vi.fn(),
    });

    element.getBoundingClientRect.mockReturnValue({
      left: NaN,
      right: 300,
      top: 100,
      bottom: 200,
      width: 200,
      height: 100,
    });

    expect(registry.updateSurface(id)).toBe(false);
    expect(registry.getSurface(id).bounds).toBeNull();
  });

  it("should reject non-finite vertical bounds", () => {
    const element = createElement();

    const id = registry.register(element, {
      onLeafLanding: vi.fn(),
    });

    element.getBoundingClientRect.mockReturnValue({
      left: 100,
      right: 300,
      top: 100,
      bottom: Infinity,
      width: 200,
      height: 100,
    });

    expect(registry.updateSurface(id)).toBe(false);
    expect(registry.getSurface(id).bounds).toBeNull();
  });

  it("should keep the surface registered when bounds are invalid", () => {
    const element = createElement();

    const id = registry.register(element, {
      onLeafLanding: vi.fn(),
    });

    element.getBoundingClientRect.mockReturnValue({
      left: 100,
      right: 300,
      top: 100,
      bottom: 100,
      width: 200,
      height: 0,
    });

    registry.updateSurface(id);

    expect(registry.getSurface(id)).not.toBeNull();
    expect(registry.size).toBe(1);
  });
});

// --------------------------------------------------
// UPDATE ALL
// --------------------------------------------------

describe("AutumnRegistry updateAll", () => {
  it("should update every registered surface", () => {
    const registry = new AutumnRegistry();

    const first = registerSurface(registry);
    const second = registerSurface(registry);

    first.element.getBoundingClientRect.mockClear();
    second.element.getBoundingClientRect.mockClear();

    registry.updateAll();

    expect(
      first.element.getBoundingClientRect
    ).toHaveBeenCalledTimes(1);

    expect(
      second.element.getBoundingClientRect
    ).toHaveBeenCalledTimes(1);
  });

  it("should safely handle an empty registry", () => {
    const registry = new AutumnRegistry();

    expect(() => registry.updateAll()).not.toThrow();
  });

  it("should remove disconnected surfaces during updates", () => {
    const registry = new AutumnRegistry();

    const first = registerSurface(registry);
    registerSurface(registry);

    first.element.isConnected = false;

    registry.updateAll();

    expect(registry.size).toBe(1);
  });
});

// --------------------------------------------------
// PARTICLE COLLISION
// --------------------------------------------------

describe("AutumnRegistry handleParticleCollision", () => {
  let registry;
  let onLeafLanding;

  beforeEach(() => {
    registry = new AutumnRegistry();
    onLeafLanding = vi.fn();

    registerSurface(registry, {
      left: 100,
      top: 200,
      width: 300,
      height: 100,
    }).onLeafLanding = onLeafLanding;
  });

  it("should detect a particle crossing a surface from above", () => {
    const particle = createParticle({
      x: 150,
      y: 220,
    });

    const result = registry.handleParticleCollision(
      particle,
      150,
      180
    );

    expect(result).toBe(true);
    expect(onLeafLanding).toHaveBeenCalledTimes(1);
  });

  it("should calculate the exact horizontal intersection", () => {
    const particle = createParticle({
      x: 250,
      y: 220,
    });

    registry.handleParticleCollision(
      particle,
      150,
      180
    );

    expect(onLeafLanding).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 100,
      })
    );
  });

  it("should convert the landing position to surface-local coordinates", () => {
    const particle = createParticle({
      x: 250,
      y: 220,
    });

    registry.handleParticleCollision(
      particle,
      150,
      180
    );

    expect(onLeafLanding).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 100,
      })
    );
  });

  it("should pass leaf appearance properties to the landing callback", () => {
    const particle = createParticle({
      size: 15,
      rotation: 1.2,
      color: "#EA580C",
      leafType: "ginkgo",
      opacity: 0.6,
    });

    registry.handleParticleCollision(
      particle,
      150,
      180
    );

    expect(onLeafLanding).toHaveBeenCalledWith({
      x: expect.any(Number),
      size: 15,
      rotation: 1.2,
      color: "#EA580C",
      leafType: "ginkgo",
      opacity: 0.6,
    });
  });

  it("should reject particles that are not moving downward", () => {
    const result = registry.handleParticleCollision(
      createParticle({ y: 180 }),
      150,
      200
    );

    expect(result).toBe(false);
    expect(onLeafLanding).not.toHaveBeenCalled();
  });

  it("should reject particles that do not cross the surface top", () => {
    const result = registry.handleParticleCollision(
      createParticle({ y: 190 }),
      150,
      180
    );

    expect(result).toBe(false);
  });

  it("should reject particles that pass below the surface completely", () => {
    const result = registry.handleParticleCollision(
      createParticle({ y: 350 }),
      150,
      180
    );

    expect(result).toBe(false);
  });

  it("should reject particles outside horizontal surface bounds", () => {
    const result = registry.handleParticleCollision(
      createParticle({ x: 450, y: 220 }),
      450,
      180
    );

    expect(result).toBe(false);
  });

  it("should detect diagonal particle crossings using the intersection point", () => {
    const particle = createParticle({
      x: 350,
      y: 220,
    });

    const result = registry.handleParticleCollision(
      particle,
      50,
      180
    );

    // At the top-edge crossing, x = 200, inside [100, 400].
    expect(result).toBe(true);
    expect(onLeafLanding).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 100,
      })
    );
  });

  it("should reject a diagonal crossing when the intersection is outside the surface", () => {
    const particle = createParticle({
      x: 500,
      y: 220,
    });

    const result = registry.handleParticleCollision(
      particle,
      400,
      180
    );

    expect(result).toBe(false);
    expect(onLeafLanding).not.toHaveBeenCalled();
  });

  it("should support intersection exactly on the left boundary", () => {
    const result = registry.handleParticleCollision(
      createParticle({ x: 100, y: 220 }),
      100,
      180
    );

    expect(result).toBe(true);
  });

  it("should support intersection exactly on the right boundary", () => {
    const result = registry.handleParticleCollision(
      createParticle({ x: 400, y: 220 }),
      400,
      180
    );

    expect(result).toBe(true);
  });

  it("should reject invalid particle coordinates", () => {
    expect(
      registry.handleParticleCollision(
        createParticle({ x: NaN }),
        150,
        180
      )
    ).toBe(false);

    expect(
      registry.handleParticleCollision(
        createParticle({ y: Infinity }),
        150,
        180
      )
    ).toBe(false);
  });

  it("should reject invalid previous coordinates", () => {
    expect(
      registry.handleParticleCollision(
        createParticle(),
        NaN,
        180
      )
    ).toBe(false);

    expect(
      registry.handleParticleCollision(
        createParticle(),
        150,
        Infinity
      )
    ).toBe(false);
  });

  it("should reject a missing particle", () => {
    expect(
      registry.handleParticleCollision(null, 150, 180)
    ).toBe(false);
  });

  it("should not detect collisions when the registry is disabled", () => {
    registry.setEnabled(false);

    const result = registry.handleParticleCollision(
      createParticle(),
      150,
      180
    );

    expect(result).toBe(false);
    expect(onLeafLanding).not.toHaveBeenCalled();
  });

  it("should not detect collisions on a disabled surface", () => {
    const surface = registry.getSurface(1);

    surface.enabled = false;

    const result = registry.handleParticleCollision(
      createParticle(),
      150,
      180
    );

    expect(result).toBe(false);
  });

  it("should not detect collisions when surface bounds are unavailable", () => {
    const surface = registry.getSurface(1);

    surface.bounds = null;

    const result = registry.handleParticleCollision(
      createParticle(),
      150,
      180
    );

    expect(result).toBe(false);
  });

  it("should notify exactly one surface when surfaces overlap", () => {
    const secondCallback = vi.fn();

    registry.register(
      createElement({
        left: 100,
        top: 200,
        width: 300,
        height: 100,
      }),
      {
        onLeafLanding: secondCallback,
      }
    );

    const result = registry.handleParticleCollision(
      createParticle(),
      150,
      180
    );

    expect(result).toBe(true);

    expect(
      onLeafLanding.mock.calls.length +
      secondCallback.mock.calls.length
    ).toBe(1);
  });

  it("should select the first surface encountered along the falling path", () => {
    const upperCallback = vi.fn();
    const lowerCallback = vi.fn();

    const collisionRegistry = new AutumnRegistry();

    collisionRegistry.register(
      createElement({
        left: 100,
        top: 250,
        width: 300,
        height: 100,
      }),
      { onLeafLanding: lowerCallback }
    );

    collisionRegistry.register(
      createElement({
        left: 100,
        top: 200,
        width: 300,
        height: 100,
      }),
      { onLeafLanding: upperCallback }
    );

    const result = collisionRegistry.handleParticleCollision(
      createParticle({ x: 150, y: 280 }),
      150,
      180
    );

    expect(result).toBe(true);
    expect(upperCallback).toHaveBeenCalledTimes(1);
    expect(lowerCallback).not.toHaveBeenCalled();
  });

  it("should select the smaller surface when intersections occur at the same height", () => {
    const largeCallback = vi.fn();
    const smallCallback = vi.fn();

    const collisionRegistry = new AutumnRegistry();

    collisionRegistry.register(
      createElement({
        left: 0,
        top: 200,
        width: 400,
        height: 100,
      }),
      { onLeafLanding: largeCallback }
    );

    collisionRegistry.register(
      createElement({
        left: 100,
        top: 200,
        width: 100,
        height: 100,
      }),
      { onLeafLanding: smallCallback }
    );

    collisionRegistry.handleParticleCollision(
      createParticle({ x: 150, y: 220 }),
      150,
      180
    );

    expect(smallCallback).toHaveBeenCalledTimes(1);
    expect(largeCallback).not.toHaveBeenCalled();
  });

  it("should not trigger multiple landing callbacks for one particle", () => {
    const secondCallback = vi.fn();

    registry.register(
      createElement({
        left: 100,
        top: 200,
        width: 300,
        height: 100,
      }),
      {
        onLeafLanding: secondCallback,
      }
    );

    registry.handleParticleCollision(
      createParticle(),
      150,
      180
    );

    expect(onLeafLanding).toHaveBeenCalledTimes(1);
    expect(secondCallback).not.toHaveBeenCalled();
  });
});

// --------------------------------------------------
// SURFACE ENABLE/DISABLE
// --------------------------------------------------

describe("AutumnRegistry enable controls", () => {
  let registry;

  beforeEach(() => {
    registry = new AutumnRegistry();
  });

  it("should disable the entire registry", () => {
    registry.setEnabled(false);

    expect(registry.isEnabled).toBe(false);
  });

  it("should enable the entire registry", () => {
    registry.setEnabled(false);
    registry.setEnabled(true);

    expect(registry.isEnabled).toBe(true);
  });

  it("should coerce registry enabled values to booleans", () => {
    registry.setEnabled(0);
    expect(registry.isEnabled).toBe(false);

    registry.setEnabled("enabled");
    expect(registry.isEnabled).toBe(true);
  });

  it("should disable an individual surface", () => {
    const { id } = registerSurface(registry);

    expect(registry.setSurfaceEnabled(id, false)).toBe(true);
    expect(registry.getSurface(id).enabled).toBe(false);
  });

  it("should enable an individual surface again", () => {
    const { id } = registerSurface(registry);

    registry.setSurfaceEnabled(id, false);
    registry.setSurfaceEnabled(id, true);

    expect(registry.getSurface(id).enabled).toBe(true);
  });

  it("should coerce individual surface enabled values to booleans", () => {
    const { id } = registerSurface(registry);

    registry.setSurfaceEnabled(id, 0);
    expect(registry.getSurface(id).enabled).toBe(false);

    registry.setSurfaceEnabled(id, "yes");
    expect(registry.getSurface(id).enabled).toBe(true);
  });

  it("should return false when changing an unknown surface", () => {
    expect(
      registry.setSurfaceEnabled(999, false)
    ).toBe(false);
  });
});

// --------------------------------------------------
// CLEAR AND GETTERS
// --------------------------------------------------

describe("AutumnRegistry clear and getters", () => {
  it("should clear all registered surfaces", () => {
    const registry = new AutumnRegistry();

    registerSurface(registry);
    registerSurface(registry);

    registry.clear();

    expect(registry.size).toBe(0);
    expect(registry.surfaces.size).toBe(0);
  });

  it("should return null for an unknown surface", () => {
    const registry = new AutumnRegistry();

    expect(registry.getSurface(999)).toBeNull();
  });

  it("should return the registered surface", () => {
    const registry = new AutumnRegistry();

    const { id, element, onLeafLanding } =
      registerSurface(registry);

    const surface = registry.getSurface(id);

    expect(surface.element).toBe(element);
    expect(surface.onLeafLanding).toBe(onLeafLanding);
  });

  it("should preserve ID progression after clearing", () => {
    const registry = new AutumnRegistry();

    const first = registerSurface(registry);

    registry.clear();

    const second = registerSurface(registry);

    expect(second.id).toBe(first.id + 1);
  });
});

// --------------------------------------------------
// SHARED REGISTRY INSTANCE
// --------------------------------------------------

describe("autumnRegistry singleton", () => {
  beforeEach(() => {
    autumnRegistry.clear();
    autumnRegistry.setEnabled(true);
  });

  it("should expose a shared AutumnRegistry instance", () => {
    expect(autumnRegistry).toBeInstanceOf(AutumnRegistry);
  });

  it("should support registration and cleanup", () => {
    const { id } = registerSurface(autumnRegistry);

    expect(autumnRegistry.size).toBe(1);

    autumnRegistry.unregister(id);

    expect(autumnRegistry.size).toBe(0);
  });
});
