
import { describe, it, expect, beforeEach } from "vitest";
import { SunlightTrail } from "../src/seasons/SunlightTrail.js";

function createTrail(options = {}) {
  return new SunlightTrail({
    random: () => 0.5,
    ...options,
  });
}

describe("SunlightTrail constructor", () => {
  it("creates a SunlightTrail instance", () => {
    const trail = createTrail();

    expect(trail).toBeInstanceOf(SunlightTrail);
  });

  it("initializes default configuration", () => {
    const trail = createTrail();

    expect(trail.maxParticles).toBe(160);
    expect(trail.emissionRate).toBe(65);
    expect(trail.lifetime).toBe(1.2);
    expect(trail.smoothing).toBe(0.22);
    expect(trail.minDistance).toBe(3);
    expect(trail.maxSpeed).toBe(2200);
  });

  it("initializes an inactive pointer", () => {
    const trail = createTrail();

    expect(trail.pointer).toEqual({
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      previousX: 0,
      previousY: 0,
      velocityX: 0,
      velocityY: 0,
      speed: 0,
      active: false,
    });
  });

  it("initializes an empty particle collection", () => {
    const trail = createTrail();

    expect(trail.particles).toEqual([]);
    expect(trail.particleCount).toBe(0);
    expect(trail.emissionAccumulator).toBe(0);
    expect(trail.isDestroyed).toBe(false);
  });

  it("accepts custom configuration", () => {
    const trail = createTrail({
      maxParticles: 80,
      emissionRate: 40,
      lifetime: 2,
      smoothing: 0.5,
      minDistance: 5,
      maxSpeed: 1500,
    });

    expect(trail.maxParticles).toBe(80);
    expect(trail.emissionRate).toBe(40);
    expect(trail.lifetime).toBe(2);
    expect(trail.smoothing).toBe(0.5);
    expect(trail.minDistance).toBe(5);
    expect(trail.maxSpeed).toBe(1500);
  });

  it("rejects a non-function random argument", () => {
    expect(() =>
      createTrail({ random: 123 }),
    ).toThrow(TypeError);
  });

  it.each([0, -1, 1.5, NaN, Infinity])(
    "rejects invalid maxParticles: %s",
    (maxParticles) => {
      expect(() =>
        createTrail({ maxParticles }),
      ).toThrow(RangeError);
    },
  );

  it.each([0, -1, NaN, Infinity])(
    "rejects invalid emissionRate: %s",
    (emissionRate) => {
      expect(() =>
        createTrail({ emissionRate }),
      ).toThrow(RangeError);
    },
  );

  it.each([0, -1, NaN, Infinity])(
    "rejects invalid lifetime: %s",
    (lifetime) => {
      expect(() =>
        createTrail({ lifetime }),
      ).toThrow(RangeError);
    },
  );

  it.each([0, -0.1, 1.01, NaN, Infinity])(
    "rejects invalid smoothing: %s",
    (smoothing) => {
      expect(() =>
        createTrail({ smoothing }),
      ).toThrow(RangeError);
    },
  );

  it.each([0, -1, NaN, Infinity])(
    "rejects invalid minDistance: %s",
    (minDistance) => {
      expect(() =>
        createTrail({ minDistance }),
      ).toThrow(RangeError);
    },
  );

  it.each([0, -1, NaN, Infinity])(
    "rejects invalid maxSpeed: %s",
    (maxSpeed) => {
      expect(() =>
        createTrail({ maxSpeed }),
      ).toThrow(RangeError);
    },
  );
});

describe("SunlightTrail.randomBetween", () => {
  it("returns the midpoint for a random value of 0.5", () => {
    const trail = createTrail();

    expect(trail.randomBetween(10, 20)).toBe(15);
  });

  it("returns the minimum when random returns zero", () => {
    const trail = createTrail({
      random: () => 0,
    });

    expect(trail.randomBetween(10, 20)).toBe(10);
  });

  it("returns the maximum when random returns one", () => {
    const trail = createTrail({
      random: () => 1,
    });

    expect(trail.randomBetween(10, 20)).toBe(20);
  });
});

describe("SunlightTrail.setPointer", () => {
  it("activates the pointer on its first position", () => {
    const trail = createTrail();

    trail.setPointer(100, 200);

    expect(trail.pointer.active).toBe(true);
    expect(trail.pointer.x).toBe(100);
    expect(trail.pointer.y).toBe(200);
    expect(trail.pointer.targetX).toBe(100);
    expect(trail.pointer.targetY).toBe(200);
    expect(trail.pointer.previousX).toBe(100);
    expect(trail.pointer.previousY).toBe(200);
  });

  it("updates target coordinates on subsequent calls", () => {
    const trail = createTrail();

    trail.setPointer(100, 200);
    trail.setPointer(300, 400);

    expect(trail.pointer.targetX).toBe(300);
    expect(trail.pointer.targetY).toBe(400);

    // Current position is changed by updatePointer, not setPointer.
    expect(trail.pointer.x).toBe(100);
    expect(trail.pointer.y).toBe(200);
  });

  it("accepts negative coordinates", () => {
    const trail = createTrail();

    trail.setPointer(-50, -100);

    expect(trail.pointer.x).toBe(-50);
    expect(trail.pointer.y).toBe(-100);
  });

  it("rejects non-finite x coordinates", () => {
    const trail = createTrail();

    expect(() => trail.setPointer(NaN, 100)).toThrow(TypeError);
    expect(() => trail.setPointer(Infinity, 100)).toThrow(TypeError);
  });

  it("rejects non-finite y coordinates", () => {
    const trail = createTrail();

    expect(() => trail.setPointer(100, NaN)).toThrow(TypeError);
    expect(() => trail.setPointer(100, Infinity)).toThrow(TypeError);
  });

  it("rejects pointer updates after destruction", () => {
    const trail = createTrail();

    trail.destroy();

    expect(() => trail.setPointer(100, 200)).toThrow(
      "SunlightTrail has been destroyed",
    );
  });
});

describe("SunlightTrail.clearPointer", () => {
  it("deactivates the pointer", () => {
    const trail = createTrail();

    trail.setPointer(100, 200);
    trail.clearPointer();

    expect(trail.pointer.active).toBe(false);
  });

  it("resets pointer velocity and speed", () => {
    const trail = createTrail();

    trail.setPointer(100, 200);

    trail.pointer.speed = 500;
    trail.pointer.velocityX = 300;
    trail.pointer.velocityY = 400;

    trail.clearPointer();

    expect(trail.pointer.speed).toBe(0);
    expect(trail.pointer.velocityX).toBe(0);
    expect(trail.pointer.velocityY).toBe(0);
  });

  it("resets the emission accumulator", () => {
    const trail = createTrail();

    trail.emissionAccumulator = 4.5;
    trail.clearPointer();

    expect(trail.emissionAccumulator).toBe(0);
  });

  it("does nothing after destruction", () => {
    const trail = createTrail();

    trail.destroy();

    expect(() => trail.clearPointer()).not.toThrow();
  });
});

describe("SunlightTrail.createParticle", () => {
  it("creates a particle with the expected properties", () => {
    const trail = createTrail();

    const particle = trail.createParticle(
      100,
      200,
      1,
      0,
      0.5,
    );

    expect(particle).toEqual(
      expect.objectContaining({
        x: expect.any(Number),
        y: expect.any(Number),
        vx: expect.any(Number),
        vy: expect.any(Number),
        size: expect.any(Number),
        opacity: expect.any(Number),
        life: expect.any(Number),
        maxLife: expect.any(Number),
        rotation: expect.any(Number),
        rotationSpeed: expect.any(Number),
        sway: expect.any(Number),
        phase: expect.any(Number),
        colorIndex: expect.any(Number),
        speed: 0.5,
      }),
    );
  });

  it("places particles within the configured size range", () => {
    const trail = createTrail();

    const particle = trail.createParticle(
      100,
      200,
      1,
      0,
      0.5,
    );

    expect(particle.size).toBeGreaterThanOrEqual(1.2);
    expect(particle.size).toBeLessThanOrEqual(3.8);
  });

  it("generates opacity within the expected range", () => {
    const trail = createTrail();

    const particle = trail.createParticle(
      100,
      200,
      1,
      0,
      0.5,
    );

    expect(particle.opacity).toBeGreaterThanOrEqual(0.55);
    expect(particle.opacity).toBeLessThanOrEqual(0.95);
  });

  it("generates lifetime based on configured lifetime", () => {
    const trail = createTrail({
      lifetime: 2,
    });

    const particle = trail.createParticle(
      100,
      200,
      1,
      0,
      0.5,
    );

    expect(particle.life).toBeGreaterThanOrEqual(1.4);
    expect(particle.life).toBeLessThanOrEqual(2.6);
    expect(particle.maxLife).toBeCloseTo(2.6);
  });

  it("generates a valid color index", () => {
    const trail = createTrail();

    const particle = trail.createParticle(
      100,
      200,
      1,
      0,
      0.5,
    );

    expect(particle.colorIndex).toBeGreaterThanOrEqual(0);
    expect(particle.colorIndex).toBeLessThan(5);
  });

  it("stores the supplied speed", () => {
    const trail = createTrail();

    const particle = trail.createParticle(
      100,
      200,
      0,
      1,
      0.85,
    );

    expect(particle.speed).toBe(0.85);
  });
});

describe("SunlightTrail.emitParticles", () => {
  it("emits the requested number of particles", () => {
    const trail = createTrail();

    trail.emitParticles(100, 200, 1, 0, 0.5, 5);

    expect(trail.particleCount).toBe(5);
  });

  it("keeps particle count within maxParticles", () => {
    const trail = createTrail({
      maxParticles: 5,
    });

    trail.emitParticles(100, 200, 1, 0, 0.5, 10);

    expect(trail.particleCount).toBe(5);
  });

  it("removes the oldest particles when capacity is exceeded", () => {
    const trail = createTrail({
      maxParticles: 3,
    });

    const oldParticle = {
      x: 10,
      y: 20,
    };

    trail.particles.push(oldParticle);

    trail.emitParticles(100, 200, 1, 0, 0.5, 3);

    expect(trail.particleCount).toBe(3);
    expect(trail.particles).not.toContain(oldParticle);
  });

  it("emits no particles when count is zero", () => {
    const trail = createTrail();

    trail.emitParticles(100, 200, 1, 0, 0.5, 0);

    expect(trail.particleCount).toBe(0);
  });
});

describe("SunlightTrail.updatePointer", () => {
  it("does nothing when the pointer is inactive", () => {
    const trail = createTrail();

    trail.updatePointer(0.016);

    expect(trail.pointer.x).toBe(0);
    expect(trail.pointer.y).toBe(0);
    expect(trail.pointer.speed).toBe(0);
  });

  it("smoothly moves the pointer towards its target", () => {
    const trail = createTrail({
      smoothing: 0.5,
    });

    trail.setPointer(0, 0);
    trail.setPointer(100, 0);

    trail.updatePointer(1 / 60);

    expect(trail.pointer.x).toBeCloseTo(50);
    expect(trail.pointer.y).toBe(0);
  });

  it("updates previous pointer coordinates", () => {
    const trail = createTrail({
      smoothing: 0.5,
    });

    trail.setPointer(20, 30);
    trail.setPointer(100, 150);

    trail.updatePointer(1 / 60);

    expect(trail.pointer.previousX).toBe(20);
    expect(trail.pointer.previousY).toBe(30);
  });

  it("calculates pointer velocity", () => {
    const trail = createTrail({
      smoothing: 0.5,
    });

    trail.setPointer(0, 0);
    trail.setPointer(100, 0);

    trail.updatePointer(1 / 60);

    expect(trail.pointer.velocityX).toBeCloseTo(3000);
    expect(trail.pointer.velocityY).toBe(0);
  });

  it("limits pointer speed to maxSpeed", () => {
    const trail = createTrail({
      smoothing: 1,
      maxSpeed: 500,
    });

    trail.setPointer(0, 0);
    trail.setPointer(1000, 0);

    trail.updatePointer(1 / 60);

    expect(trail.pointer.speed).toBe(500);
  });

  it("updates both horizontal and vertical pointer movement", () => {
    const trail = createTrail({
      smoothing: 0.5,
    });

    trail.setPointer(0, 0);
    trail.setPointer(100, 100);

    trail.updatePointer(1 / 60);

    expect(trail.pointer.x).toBeCloseTo(50);
    expect(trail.pointer.y).toBeCloseTo(50);
    expect(trail.pointer.velocityX).toBeCloseTo(3000);
    expect(trail.pointer.velocityY).toBeCloseTo(3000);
  });
});

describe("SunlightTrail.updateParticles", () => {
  it("decreases particle lifetime", () => {
    const trail = createTrail();

    const particle = {
      x: 100,
      y: 100,
      vx: 0,
      vy: 0,
      life: 1,
      maxLife: 1,
      phase: 0,
      sway: 0,
      rotation: 0,
      rotationSpeed: 0,
      opacity: 1,
    };

    trail.particles.push(particle);

    trail.updateParticles(0.2);

    expect(particle.life).toBeCloseTo(0.8);
  });

  it("removes expired particles", () => {
    const trail = createTrail();

    trail.particles.push(
      {
        life: 0.05,
        maxLife: 1,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        phase: 0,
        sway: 0,
        rotation: 0,
        rotationSpeed: 0,
        opacity: 1,
      },
      {
        life: 1,
        maxLife: 1,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        phase: 0,
        sway: 0,
        rotation: 0,
        rotationSpeed: 0,
        opacity: 1,
      },
    );

    trail.updateParticles(0.1);

    expect(trail.particleCount).toBe(1);
    expect(trail.particles[0].life).toBeCloseTo(0.9);
  });

  it("updates particle position", () => {
    const trail = createTrail();

    const particle = {
      x: 100,
      y: 100,
      vx: 20,
      vy: -10,
      life: 1,
      maxLife: 1,
      phase: 0,
      sway: 0,
      rotation: 0,
      rotationSpeed: 0,
      opacity: 1,
    };

    trail.particles.push(particle);

    trail.updateParticles(0.1);

    expect(particle.x).toBeCloseTo(102);
    expect(particle.y).toBeCloseTo(99);
  });

  it("updates particle phase and rotation", () => {
    const trail = createTrail();

    const particle = {
      x: 100,
      y: 100,
      vx: 0,
      vy: 0,
      life: 1,
      maxLife: 1,
      phase: 0,
      sway: 0,
      rotation: 0,
      rotationSpeed: 2,
      opacity: 1,
    };

    trail.particles.push(particle);

    trail.updateParticles(0.1);

    expect(particle.phase).toBeCloseTo(0.2);
    expect(particle.rotation).toBeCloseTo(0.2);
  });

  it("applies velocity damping", () => {
    const trail = createTrail();

    const particle = {
      x: 100,
      y: 100,
      vx: 100,
      vy: 50,
      life: 1,
      maxLife: 1,
      phase: 0,
      sway: 0,
      rotation: 0,
      rotationSpeed: 0,
      opacity: 1,
    };

    trail.particles.push(particle);

    trail.updateParticles(1 / 60);

    expect(particle.vx).toBeCloseTo(94);
    expect(particle.vy).toBeCloseTo(47);
  });

  it("updates opacity based on remaining lifetime", () => {
    const trail = createTrail();

    const particle = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0.5,
      maxLife: 1,
      phase: 0,
      sway: 0,
      rotation: 0,
      rotationSpeed: 0,
      opacity: 1,
    };

    trail.particles.push(particle);

    trail.updateParticles(0.1);

    expect(particle.opacity).toBeCloseTo(0.4);
  });

  it("updates particle horizontal sway", () => {
    const trail = createTrail();

    const particle = {
      x: 100,
      y: 100,
      vx: 0,
      vy: 0,
      life: 1,
      maxLife: 1,
      phase: 0,
      sway: 2,
      rotation: 0,
      rotationSpeed: 0,
      opacity: 1,
    };

    trail.particles.push(particle);

    trail.updateParticles(0.1);

    expect(particle.x).toBeGreaterThan(100);
  });
});

describe("SunlightTrail.update", () => {
  it("does nothing when deltaTime is zero", () => {
    const trail = createTrail();

    trail.setPointer(100, 100);
    trail.setPointer(300, 300);

    const originalX = trail.pointer.x;
    const originalY = trail.pointer.y;

    trail.update(0);

    expect(trail.pointer.x).toBe(originalX);
    expect(trail.pointer.y).toBe(originalY);
    expect(trail.particleCount).toBe(0);
  });

  it("rejects negative deltaTime", () => {
    const trail = createTrail();

    expect(() => trail.update(-0.1)).toThrow(RangeError);
  });

  it("rejects non-finite deltaTime", () => {
    const trail = createTrail();

    expect(() => trail.update(NaN)).toThrow(RangeError);
    expect(() => trail.update(Infinity)).toThrow(RangeError);
  });

  it("does not emit particles while pointer is inactive", () => {
    const trail = createTrail();

    trail.update(0.1);

    expect(trail.particleCount).toBe(0);
  });

  it("does not emit particles below the minimum movement speed", () => {
    const trail = createTrail({
      smoothing: 1,
    });

    trail.setPointer(100, 100);
    trail.setPointer(100.05, 100);

    trail.update(1 / 60);

    expect(trail.particleCount).toBe(0);
  });

  it("emits particles when the pointer moves quickly", () => {
    const trail = createTrail({
      smoothing: 1,
      emissionRate: 120,
    });

    trail.setPointer(0, 0);
    trail.setPointer(100, 0);

    trail.update(0.1);

    expect(trail.particleCount).toBeGreaterThan(0);
  });

  it("limits emission to twelve particles per update", () => {
    const trail = createTrail({
      smoothing: 1,
      emissionRate: 10000,
    });

    trail.setPointer(0, 0);
    trail.setPointer(1000, 0);

    trail.update(0.1);

    expect(trail.particleCount).toBe(12);
  });

  it("retains fractional emission in the accumulator", () => {
    const trail = createTrail({
      smoothing: 1,
      emissionRate: 10,
    });

    trail.setPointer(0, 0);
    trail.setPointer(100, 0);

    trail.update(0.01);

    expect(trail.emissionAccumulator).toBeGreaterThanOrEqual(0);
    expect(trail.emissionAccumulator).toBeLessThan(1);
  });

  it("caps pointer speed at maxSpeed during emission", () => {
    const trail = createTrail({
      smoothing: 1,
      maxSpeed: 100,
      emissionRate: 100,
    });

    trail.setPointer(0, 0);
    trail.setPointer(1000, 0);

    trail.update(0.1);

    expect(trail.pointer.speed).toBe(100);
    expect(trail.particleCount).toBeGreaterThan(0);
  });

  it("does not update after destruction", () => {
    const trail = createTrail();

    trail.destroy();

    expect(() => trail.update(0.1)).toThrow(
      "SunlightTrail has been destroyed",
    );
  });
});

describe("SunlightTrail.clear", () => {
  it("removes all particles", () => {
    const trail = createTrail();

    trail.emitParticles(100, 100, 1, 0, 0.5, 5);
    trail.clear();

    expect(trail.particleCount).toBe(0);
    expect(trail.particles).toEqual([]);
  });

  it("resets the emission accumulator", () => {
    const trail = createTrail();

    trail.emissionAccumulator = 3.5;
    trail.clear();

    expect(trail.emissionAccumulator).toBe(0);
  });
});

describe("SunlightTrail.destroy", () => {
  it("clears particles and pointer state", () => {
    const trail = createTrail();

    trail.setPointer(100, 100);
    trail.emitParticles(100, 100, 1, 0, 0.5, 5);

    trail.destroy();

    expect(trail.isDestroyed).toBe(true);
    expect(trail.particleCount).toBe(0);
    expect(trail.pointer.active).toBe(false);
    expect(trail.emissionAccumulator).toBe(0);
  });

  it("is safe to call multiple times", () => {
    const trail = createTrail();

    expect(() => {
      trail.destroy();
      trail.destroy();
    }).not.toThrow();

    expect(trail.isDestroyed).toBe(true);
  });

  it("rejects updates after destruction", () => {
    const trail = createTrail();

    trail.destroy();

    expect(() => trail.update(0.1)).toThrow();
  });

  it("rejects pointer updates after destruction", () => {
    const trail = createTrail();

    trail.destroy();

    expect(() => trail.setPointer(10, 20)).toThrow();
  });
});

describe("SunlightTrail particleCount", () => {
  it("returns the current number of particles", () => {
    const trail = createTrail();

    trail.emitParticles(100, 100, 1, 0, 0.5, 4);

    expect(trail.particleCount).toBe(4);
    expect(trail.getParticleCount()).toBe(4);
  });
});
