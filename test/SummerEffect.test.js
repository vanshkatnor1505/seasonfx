
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SummerEffect } from "../src/seasons/SummerEffect.js";

// Mock the particle system so these tests focus on SummerEffect.
vi.mock("../src/core/ParticleSystem.js", () => ({
  ParticleSystem: class {
    constructor({ canvas, drawParticle, maxParticles, onUpdate }) {
      this.canvas = canvas;
      this.drawParticle = drawParticle;
      this.maxParticles = maxParticles;
      this.onUpdate = onUpdate;

      this.engine = {
        particles: [],
      };

      this.renderer = {
        context: {},
      };

      this.isRunning = false;
      this.isPaused = false;
      this.destroyed = false;
    }

    spawn(factory, count) {
      for (let i = 0; i < count; i++) {
        this.engine.particles.push(factory());
      }
    }

    resize(width, height) {
      this.width = width;
      this.height = height;
    }

    render() {
      this.renderCount = (this.renderCount || 0) + 1;
    }

    start() {
      this.isRunning = true;
      this.isPaused = false;
    }

    pause() {
      this.isPaused = true;
      this.isRunning = false;
    }

    resume() {
      this.isRunning = true;
      this.isPaused = false;
    }

    stop() {
      this.isRunning = false;
      this.isPaused = false;
    }

    destroy() {
      this.destroyed = true;
      this.isRunning = false;
    }

    get particleCount() {
      return this.engine.particles.length;
    }
  },
}));

vi.mock("../src/seasons/SunRayRenderer.js", () => ({
  SunRayRenderer: class {
    constructor(options) {
      this.options = options;
      this.speed = options.speed;
      this.destroyed = false;
    }

    update(deltaTime) {
      this.lastDeltaTime = deltaTime;
    }

    resize(width, height) {
      this.width = width;
      this.height = height;
    }

    setSpeed(speed) {
      this.speed = speed;
    }

    render(context) {
      this.lastContext = context;
    }

    destroy() {
      this.destroyed = true;
    }
  },
}));

vi.mock("../src/seasons/SunlightTrail.js", () => ({
  SunlightTrail: class {
    constructor(options) {
      this.options = options;
      this.pointer = null;
      this.destroyed = false;
      this.particleCount = 0;
    }

    setPointer(x, y) {
      this.pointer = { x, y };
    }

    clearPointer() {
      this.pointer = null;
    }

    update(deltaTime) {
      this.lastDeltaTime = deltaTime;
    }

    destroy() {
      this.destroyed = true;
    }
  },
}));

vi.mock("../src/seasons/SunlightTrailRenderer.js", () => ({
  SunlightTrailRenderer: class {
    constructor(options) {
      this.options = options;
      this.destroyed = false;
    }

    setColors(colors) {
      this.colors = colors;
    }

    render(context, trail) {
      this.lastContext = context;
      this.lastTrail = trail;
    }

    destroy() {
      this.destroyed = true;
    }
  },
}));

function createCanvas({
  width = 800,
  height = 600,
  boundsWidth = width,
  boundsHeight = height,
  context = {},
} = {}) {
  return {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    getBoundingClientRect: vi.fn(() => ({
      width: boundsWidth,
      height: boundsHeight,
    })),
    getContext: vi.fn(() => context),
  };
}

function createEffect(options = {}) {
  return new SummerEffect({
    canvas: createCanvas(),
    random: () => 0.5,
    ...options,
  });
}

describe("SummerEffect constructor", () => {
  it("creates a SummerEffect instance", () => {
    const effect = createEffect();

    expect(effect).toBeInstanceOf(SummerEffect);

    effect.destroy();
  });

  it("initializes default configuration", () => {
    const effect = createEffect();

    expect(effect.intensity).toBe(50);
    expect(effect.speed).toBe(1);
    expect(effect.wind).toBe(0);
    expect(effect.maxParticles).toBe(200);

    effect.destroy();
  });

  it("initializes canvas dimensions", () => {
    const canvas = createCanvas({
      boundsWidth: 900,
      boundsHeight: 500,
    });

    const effect = new SummerEffect({
      canvas,
      random: () => 0.5,
    });

    expect(effect.width).toBe(900);
    expect(effect.height).toBe(500);
    expect(effect.system.width).toBe(900);
    expect(effect.system.height).toBe(500);

    effect.destroy();
  });

  it("uses fallback canvas dimensions when bounds are zero", () => {
    const canvas = createCanvas({
      width: 640,
      height: 480,
      boundsWidth: 0,
      boundsHeight: 0,
    });

    const effect = new SummerEffect({
      canvas,
      random: () => 0.5,
    });

    expect(effect.width).toBe(640);
    expect(effect.height).toBe(480);

    effect.destroy();
  });

  it("populates particles according to intensity", () => {
    const effect = createEffect({
      intensity: 50,
      maxParticles: 100,
    });

    expect(effect.particleCount).toBe(50);

    effect.destroy();
  });

  it("rounds the target particle count", () => {
    const effect = createEffect({
      intensity: 33,
      maxParticles: 10,
    });

    expect(effect.particleCount).toBe(3);

    effect.destroy();
  });

  it("does not exceed maxParticles", () => {
    const effect = createEffect({
      intensity: 100,
      maxParticles: 20,
    });

    expect(effect.particleCount).toBe(20);

    effect.destroy();
  });

  it("rejects a missing canvas", () => {
    expect(() => new SummerEffect()).toThrow(TypeError);
  });

  it.each([0, -1, 101, NaN, Infinity])(
    "rejects invalid intensity: %s",
    (intensity) => {
      expect(() =>
        createEffect({ intensity }),
      ).toThrow(RangeError);
    },
  );

  it.each([0, -1, NaN, Infinity])(
    "rejects invalid speed: %s",
    (speed) => {
      expect(() =>
        createEffect({ speed }),
      ).toThrow(RangeError);
    },
  );

  it.each([NaN, Infinity, -Infinity])(
    "rejects invalid wind: %s",
    (wind) => {
      expect(() =>
        createEffect({ wind }),
      ).toThrow(TypeError);
    },
  );

  it.each([0, -1, 1.5, NaN, Infinity])(
    "rejects invalid maxParticles: %s",
    (maxParticles) => {
      expect(() =>
        createEffect({ maxParticles }),
      ).toThrow(RangeError);
    },
  );

  it("rejects a non-function random argument", () => {
    expect(() =>
      createEffect({ random: 123 }),
    ).toThrow(TypeError);
  });

  it.each([
    [],
    "yellow",
    [""],
    [null],
    [123],
  ])("rejects invalid colors", (colors) => {
    expect(() =>
      createEffect({ colors }),
    ).toThrow(TypeError);
  });

  it.each([
    [],
    "dust",
    ["invalid"],
    ["dust", "invalid"],
  ])("rejects invalid particle types", (particleTypes) => {
    expect(() =>
      createEffect({ particleTypes }),
    ).toThrow(TypeError);
  });

  it("copies supplied colors and particle types", () => {
    const colors = ["#FFAA00"];
    const particleTypes = ["glow"];

    const effect = createEffect({
      colors,
      particleTypes,
    });

    expect(effect.colors).toEqual(colors);
    expect(effect.particleTypes).toEqual(particleTypes);

    expect(effect.colors).not.toBe(colors);
    expect(effect.particleTypes).not.toBe(particleTypes);

    effect.destroy();
  });
});

describe("SummerEffect particle creation", () => {
  it("creates particles with motion properties", () => {
    const effect = createEffect();

    const particle = effect.createParticle();

    expect(particle.baseVx).toBeDefined();
    expect(particle.baseVy).toBeDefined();
    expect(particle.baseSize).toBeGreaterThan(0);

    expect(particle.swayOffset).toBe(0);
    expect(particle.verticalOffset).toBe(0);

    effect.destroy();
  });

  it("uses configured colors", () => {
    const effect = createEffect({
      colors: ["#123456"],
    });

    const particle = effect.createParticle();

    expect(particle.color).toBe("#123456");

    effect.destroy();
  });

  it("uses configured particle types", () => {
    const effect = createEffect({
      particleTypes: ["glow"],
    });

    const particle = effect.createParticle();

    expect(particle.particleType).toBe("glow");

    effect.destroy();
  });

  it("applies speed and wind to particle motion", () => {
    const effect = createEffect({
      speed: 2,
      wind: 3,
    });

    const particle = effect.createParticle();

    expect(particle.vx).toBeCloseTo(
      (particle.baseVx * 2 + 3) * particle.depth,
    );

    expect(particle.vy).toBeCloseTo(
      particle.baseVy * 2 * particle.depth,
    );

    effect.destroy();
  });

  it("uses depth as one when a particle has no depth value", () => {
    const effect = createEffect({
      speed: 2,
      wind: 1,
    });

    const particle = {
      baseVx: 3,
      baseVy: -2,
    };

    effect.applyParticleMotion(particle);

    expect(particle.vx).toBe(7);
    expect(particle.vy).toBe(-4);

    effect.destroy();
  });
});

describe("SummerEffect pointer interaction", () => {
  it("sets the sunlight trail pointer position", () => {
    const effect = createEffect();

    effect.setPointer(120, 240);

    expect(effect.sunlightTrail.pointer).toEqual({
      x: 120,
      y: 240,
    });

    effect.destroy();
  });

  it("clears the sunlight trail pointer", () => {
    const effect = createEffect();

    effect.setPointer(120, 240);
    effect.clearPointer();

    expect(effect.sunlightTrail.pointer).toBeNull();

    effect.destroy();
  });

  it("does nothing when clearing pointer after destruction", () => {
    const effect = createEffect();

    effect.destroy();

    expect(() => effect.clearPointer()).not.toThrow();
  });
});

describe("SummerEffect intensity", () => {
  it("increases particle count when intensity increases", () => {
    const effect = createEffect({
      intensity: 25,
      maxParticles: 100,
    });

    effect.setIntensity(50);

    expect(effect.particleCount).toBe(50);

    effect.destroy();
  });

  it("decreases particle count when intensity decreases", () => {
    const effect = createEffect({
      intensity: 80,
      maxParticles: 100,
    });

    effect.setIntensity(30);

    expect(effect.particleCount).toBe(30);

    effect.destroy();
  });

  it("keeps particle count unchanged when intensity is unchanged", () => {
    const effect = createEffect({
      intensity: 50,
      maxParticles: 100,
    });

    effect.setIntensity(50);

    expect(effect.particleCount).toBe(50);

    effect.destroy();
  });

  it("renders after changing intensity", () => {
    const effect = createEffect();

    effect.setIntensity(70);

    expect(effect.system.renderCount).toBeGreaterThan(0);

    effect.destroy();
  });

  it.each([0, -1, 101, NaN, Infinity])(
    "rejects invalid intensity updates: %s",
    (intensity) => {
      const effect = createEffect();

      expect(() =>
        effect.setIntensity(intensity),
      ).toThrow(RangeError);

      effect.destroy();
    },
  );
});

describe("SummerEffect speed and wind", () => {
  it("updates particle velocities when speed changes", () => {
    const effect = createEffect({
      speed: 1,
    });

    const particle = effect.system.engine.particles[0];

    effect.setSpeed(2);

    expect(particle.vx).toBeCloseTo(
      (particle.baseVx * 2 + effect.wind) * particle.depth,
    );

    expect(particle.vy).toBeCloseTo(
      particle.baseVy * 2 * particle.depth,
    );

    expect(effect.speed).toBe(2);
    expect(effect.sunRayRenderer.speed).toBe(2);

    effect.destroy();
  });

  it("updates particle velocities when wind changes", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];

    effect.setWind(4);

    expect(particle.vx).toBeCloseTo(
      (particle.baseVx * effect.speed + 4) * particle.depth,
    );

    expect(particle.vy).toBeCloseTo(
      particle.baseVy * effect.speed * particle.depth,
    );

    expect(effect.wind).toBe(4);

    effect.destroy();
  });

  it("rejects invalid speed updates", () => {
    const effect = createEffect();

    expect(() => effect.setSpeed(0)).toThrow(RangeError);
    expect(() => effect.setSpeed(-1)).toThrow(RangeError);
    expect(() => effect.setSpeed(NaN)).toThrow(RangeError);

    effect.destroy();
  });

  it("rejects non-finite wind updates", () => {
    const effect = createEffect();

    expect(() => effect.setWind(NaN)).toThrow(TypeError);
    expect(() => effect.setWind(Infinity)).toThrow(TypeError);

    effect.destroy();
  });
});

describe("SummerEffect colors and particle types", () => {
  it("updates particle colors", () => {
    const effect = createEffect({
      colors: ["#111111"],
    });

    effect.setColors(["#ABCDEF"]);

    for (const particle of effect.system.engine.particles) {
      expect(particle.color).toBe("#ABCDEF");
    }

    expect(effect.sunlightTrailRenderer.colors).toEqual([
      "#ABCDEF",
    ]);

    effect.destroy();
  });

  it("copies updated colors", () => {
    const effect = createEffect();

    const colors = ["#ABCDEF"];

    effect.setColors(colors);

    expect(effect.colors).toEqual(colors);
    expect(effect.colors).not.toBe(colors);

    effect.destroy();
  });

  it("renders after changing colors", () => {
    const effect = createEffect();

    effect.setColors(["#ABCDEF"]);

    expect(effect.system.renderCount).toBeGreaterThan(0);

    effect.destroy();
  });

  it("rejects invalid color updates", () => {
    const effect = createEffect();

    expect(() => effect.setColors([])).toThrow(TypeError);
    expect(() => effect.setColors([""])).toThrow(TypeError);
    expect(() => effect.setColors([123])).toThrow(TypeError);

    effect.destroy();
  });

  it("updates existing particle types", () => {
    const effect = createEffect({
      particleTypes: ["dust"],
    });

    effect.setParticleTypes(["glow"]);

    for (const particle of effect.system.engine.particles) {
      expect(particle.particleType).toBe("glow");
      expect(particle.size).toBe(particle.baseSize);
    }

    effect.destroy();
  });

  it("copies updated particle types", () => {
    const effect = createEffect();

    const types = ["pollen"];

    effect.setParticleTypes(types);

    expect(effect.particleTypes).toEqual(types);
    expect(effect.particleTypes).not.toBe(types);

    effect.destroy();
  });

  it("rejects invalid particle type updates", () => {
    const effect = createEffect();

    expect(() => effect.setParticleTypes([])).toThrow(TypeError);
    expect(() => effect.setParticleTypes(["invalid"])).toThrow(TypeError);

    effect.destroy();
  });
});

describe("SummerEffect particle updates", () => {
  it("updates sun rays and sunlight trail", () => {
    const effect = createEffect();

    effect.updateParticles(0.05);

    expect(effect.sunRayRenderer.lastDeltaTime).toBe(0.05);
    expect(effect.sunlightTrail.lastDeltaTime).toBe(0.05);

    effect.destroy();
  });

  it("does not move particles when deltaTime is zero", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];
    const original = {
      x: particle.x,
      y: particle.y,
      phase: particle.phase,
      opacity: particle.opacity,
      rotation: particle.rotation,
    };

    effect.updateParticles(0);

    expect(particle.x).toBe(original.x);
    expect(particle.y).toBe(original.y);
    expect(particle.phase).toBe(original.phase);
    expect(particle.opacity).toBe(original.opacity);
    expect(particle.rotation).toBe(original.rotation);

    effect.destroy();
  });

  it("updates particle floating motion", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];
    const originalPhase = particle.phase;

    effect.updateParticles(0.1);

    expect(particle.phase).toBeGreaterThan(originalPhase);
    expect(particle.opacityPhase).toBeGreaterThan(0);

    effect.destroy();
  });

  it("updates particle rotation", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];
    const originalRotation = particle.rotation;

    effect.updateParticles(0.1);

    expect(particle.rotation).toBeCloseTo(
      originalRotation + particle.rotationSpeed * 0.1,
    );

    effect.destroy();
  });

  it("keeps opacity within its configured limits", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];

    particle.baseOpacity = 1;
    particle.opacityPhase = Math.PI / 2;

    effect.updateParticles(0.1);

    expect(particle.opacity).toBeLessThanOrEqual(1);
    expect(particle.opacity).toBeGreaterThanOrEqual(0.15);

    effect.destroy();
  });

  it("wraps particles beyond the left edge", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];

    particle.x = -particle.size - 1;
    particle.swayOffset = 0;

    effect.updateParticles(0.01);

    expect(particle.x).toBeGreaterThan(effect.width - 1);
    expect(particle.swayOffset).toBe(0);

    effect.destroy();
  });

  it("wraps particles beyond the right edge", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];

    particle.x = effect.width + particle.size + 1;
    particle.swayOffset = 0;

    effect.updateParticles(0.01);

    expect(particle.x).toBeLessThan(0);
    expect(particle.swayOffset).toBe(0);

    effect.destroy();
  });

  it("wraps particles beyond the top edge", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];

    particle.y = -particle.size - 1;
    particle.verticalOffset = 0;

    effect.updateParticles(0.01);

    expect(particle.y).toBeGreaterThan(effect.height - 1);
    expect(particle.verticalOffset).toBe(0);

    effect.destroy();
  });

  it("wraps particles beyond the bottom edge", () => {
    const effect = createEffect();

    const particle = effect.system.engine.particles[0];

    particle.y = effect.height + particle.size + 1;
    particle.verticalOffset = 0;

    effect.updateParticles(0.01);

    expect(particle.y).toBeLessThan(0);
    expect(particle.verticalOffset).toBe(0);

    effect.destroy();
  });

  it.each([-1, NaN, Infinity])(
    "rejects invalid deltaTime: %s",
    (deltaTime) => {
      const effect = createEffect();

      expect(() =>
        effect.updateParticles(deltaTime),
      ).toThrow(RangeError);

      effect.destroy();
    },
  );
});

describe("SummerEffect resizing", () => {
  it("updates canvas dimensions", () => {
    const effect = createEffect();

    effect.resize(1200, 700);

    expect(effect.width).toBe(1200);
    expect(effect.height).toBe(700);

    expect(effect.system.width).toBe(1200);
    expect(effect.system.height).toBe(700);

    expect(effect.sunRayRenderer.width).toBe(1200);
    expect(effect.sunRayRenderer.height).toBe(700);

    effect.destroy();
  });

  it("rejects invalid dimensions", () => {
    const effect = createEffect();

    expect(() => effect.resize(0, 500)).toThrow(RangeError);
    expect(() => effect.resize(500, 0)).toThrow(RangeError);
    expect(() => effect.resize(-1, 500)).toThrow(RangeError);
    expect(() => effect.resize(500, NaN)).toThrow(RangeError);

    effect.destroy();
  });
});

describe("SummerEffect rendering", () => {
  it("renders the particle system, sun rays and sunlight trail", () => {
    const effect = createEffect();

    effect.system.render();

    expect(effect.system.renderCount).toBe(1);
    expect(effect.sunRayRenderer.lastContext).toBe(effect.context);
    expect(effect.sunlightTrailRenderer.lastContext).toBe(effect.context);
    expect(effect.sunlightTrailRenderer.lastTrail).toBe(
      effect.sunlightTrail,
    );

    effect.destroy();
  });

  it("does not render after destruction", () => {
    const effect = createEffect();

    effect.destroy();

    expect(() => effect.system.render()).not.toThrow();
    expect(effect.system.renderCount || 0).toBe(0);
  });
});

describe("SummerEffect lifecycle", () => {
  it("starts the particle system", () => {
    const effect = createEffect();

    effect.start();

    expect(effect.isRunning).toBe(true);

    effect.destroy();
  });

  it("pauses the particle system", () => {
    const effect = createEffect();

    effect.start();
    effect.pause();

    expect(effect.isPaused).toBe(true);

    effect.destroy();
  });

  it("resumes the particle system", () => {
    const effect = createEffect();

    effect.start();
    effect.pause();
    effect.resume();

    expect(effect.isRunning).toBe(true);
    expect(effect.isPaused).toBe(false);

    effect.destroy();
  });

  it("stops the particle system", () => {
    const effect = createEffect();

    effect.start();
    effect.stop();

    expect(effect.isRunning).toBe(false);

    effect.destroy();
  });

  it("destroys all internal systems", () => {
    const effect = createEffect();

    effect.destroy();

    expect(effect.isDestroyed).toBe(true);
    expect(effect.system.destroyed).toBe(true);
    expect(effect.sunRayRenderer.destroyed).toBe(true);
    expect(effect.sunlightTrail.destroyed).toBe(true);
    expect(effect.sunlightTrailRenderer.destroyed).toBe(true);
  });

  it("makes destroy idempotent", () => {
    const effect = createEffect();

    expect(() => {
      effect.destroy();
      effect.destroy();
    }).not.toThrow();

    expect(effect.isDestroyed).toBe(true);
  });

  it("rejects operations requiring an active effect after destruction", () => {
    const effect = createEffect();

    effect.destroy();

    expect(() => effect.setPointer(10, 20)).toThrow();
    expect(() => effect.setIntensity(50)).toThrow();
    expect(() => effect.setSpeed(2)).toThrow();
    expect(() => effect.setWind(2)).toThrow();
    expect(() => effect.setColors(["#FFFFFF"])).toThrow();
    expect(() => effect.setParticleTypes(["dust"])).toThrow();
    expect(() => effect.resize(500, 500)).toThrow();
    expect(() => effect.start()).toThrow();
    expect(() => effect.resume()).toThrow();
  });

  it("allows pause and stop after destruction without throwing", () => {
    const effect = createEffect();

    effect.destroy();

    expect(() => effect.pause()).not.toThrow();
    expect(() => effect.stop()).not.toThrow();
  });
});

describe("SummerEffect getters", () => {
  it("returns the particle count", () => {
    const effect = createEffect({
      intensity: 40,
      maxParticles: 100,
    });

    expect(effect.particleCount).toBe(40);

    effect.destroy();
  });

  it("returns the sunlight trail particle count", () => {
    const effect = createEffect();

    expect(effect.trailParticleCount).toBe(0);

    effect.destroy();
  });

  it("returns running and paused states", () => {
    const effect = createEffect();

    expect(effect.isRunning).toBe(false);
    expect(effect.isPaused).toBe(false);

    effect.start();

    expect(effect.isRunning).toBe(true);

    effect.pause();

    expect(effect.isPaused).toBe(true);

    effect.destroy();
  });
});
