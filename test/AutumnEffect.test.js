
import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  createAutumnLeaf: vi.fn(),
  drawAutumnLeaf: vi.fn(),
  handleParticleCollision: vi.fn(),
}));

vi.mock("../src/core/ParticleSystem.js", () => ({
  ParticleSystem: class {
    constructor(options) {
      this.options = options;
      this.engine = {
        particles: [],
      };

      this.maxParticles = options.maxParticles;
      this.running = false;
      this.paused = false;
      this.resizeCalls = [];
      this.renderCalls = 0;
      this.startCalls = 0;
      this.pauseCalls = 0;
      this.resumeCalls = 0;
      this.stopCalls = 0;
      this.destroyCalls = 0;
    }

    spawn(factory, count) {
      let spawned = 0;

      while (
        spawned < count &&
        this.engine.particles.length < this.maxParticles
      ) {
        this.engine.particles.push(factory());
        spawned += 1;
      }

      return spawned;
    }

    resize(width, height) {
      this.resizeCalls.push([width, height]);
    }

    render() {
      this.renderCalls += 1;
    }

    start() {
      this.running = true;
      this.paused = false;
      this.startCalls += 1;
    }

    pause() {
      this.paused = true;
      this.pauseCalls += 1;
    }

    resume() {
      this.running = true;
      this.paused = false;
      this.resumeCalls += 1;
    }

    stop() {
      this.running = false;
      this.paused = false;
      this.stopCalls += 1;
    }

    destroy() {
      this.running = false;
      this.paused = false;
      this.engine.particles = [];
      this.destroyCalls += 1;
    }

    get particleCount() {
      return this.engine.particles.length;
    }

    get isRunning() {
      return this.running;
    }

    get isPaused() {
      return this.paused;
    }
  },
}));

vi.mock("../src/seasons/autumn.js", () => ({
  AUTUMN_COLORS: [
    "#D97706",
    "#EA580C",
    "#DC2626",
    "#B45309",
    "#CA8A04",
  ],
  AUTUMN_LEAF_TYPES: [
    "maple",
    "oak",
    "birch",
    "ginkgo",
    "classic",
  ],
  createAutumnLeaf: mocks.createAutumnLeaf,
  drawAutumnLeaf: mocks.drawAutumnLeaf,
}));

vi.mock("../src/seasons/AutumnRegistry.js", () => ({
  autumnRegistry: {
    handleParticleCollision: mocks.handleParticleCollision,
  },
}));

import { AutumnEffect } from "../src/seasons/AutumnEffect.js";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function createCanvas({
  width = 800,
  height = 600,
  left = 0,
  top = 0,
} = {}) {
  return {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    getBoundingClientRect: vi.fn(() => ({
      width,
      height,
      left,
      top,
      right: left + width,
      bottom: top + height,
    })),
  };
}

function createParticle(overrides = {}) {
  return {
    x: 100,
    y: 100,
    vx: 10,
    vy: 20,
    baseVx: 10,
    baseVy: 20,
    size: 10,
    opacity: 0.8,
    rotation: 0,
    rotationSpeed: 0.5,
    color: "#D97706",
    leafType: "maple",
    widthScale: 0.9,

    reset: vi.fn(function (properties) {
      Object.assign(this, properties);
    }),

    ...overrides,
  };
}

function createEffect(overrides = {}) {
  const canvas = createCanvas();

  const effect = new AutumnEffect({
    canvas,
    random: () => 0.5,
    ...overrides,
  });

  return { effect, canvas };
}

// --------------------------------------------------
// MOCK SETUP
// --------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks();

  mocks.createAutumnLeaf.mockImplementation(() => ({
    x: 100,
    y: 100,
    vx: 10,
    vy: 20,
    baseVx: 10,
    baseVy: 20,
    size: 10,
    opacity: 0.8,
    rotation: 0,
    rotationSpeed: 0.5,
    color: "#D97706",
    leafType: "maple",
  }));

  mocks.handleParticleCollision.mockReturnValue(false);
});

// --------------------------------------------------
// CONSTRUCTOR
// --------------------------------------------------

describe("AutumnEffect constructor", () => {
  it("should initialize with default configuration", () => {
    const { effect } = createEffect();

    expect(effect.intensity).toBe(50);
    expect(effect.speed).toBe(1);
    expect(effect.wind).toBe(0);
    expect(effect.maxParticles).toBe(200);
    expect(effect.width).toBe(800);
    expect(effect.height).toBe(600);
    expect(effect.isDestroyed).toBe(false);
  });

  it("should initialize custom configuration", () => {
    const { effect } = createEffect({
      intensity: 75,
      speed: 2,
      wind: 5,
      maxParticles: 80,
    });

    expect(effect.intensity).toBe(75);
    expect(effect.speed).toBe(2);
    expect(effect.wind).toBe(5);
    expect(effect.maxParticles).toBe(80);
  });

  it("should create the particle system with the expected options", () => {
    const { effect } = createEffect({
      maxParticles: 60,
    });

    expect(effect.system.options).toMatchObject({
      maxParticles: 60,
      drawParticle: mocks.drawAutumnLeaf,
    });

    expect(effect.system.options.canvas).toBe(effect.canvas);
    expect(effect.system.options.onUpdate).toBeTypeOf("function");
  });

  it("should resize the system using canvas dimensions", () => {
    const { effect } = createEffect();

    expect(effect.system.resizeCalls).toEqual([
      [800, 600],
    ]);
  });

  it("should populate particles according to intensity", () => {
    const { effect } = createEffect({
      maxParticles: 100,
      intensity: 50,
    });

    expect(effect.particleCount).toBe(50);
  });

  it("should round the initial population count", () => {
    const { effect } = createEffect({
      maxParticles: 101,
      intensity: 50,
    });

    expect(effect.particleCount).toBe(51);
  });

  it("should not exceed maxParticles during population", () => {
    const { effect } = createEffect({
      maxParticles: 10,
      intensity: 100,
    });

    expect(effect.particleCount).toBe(10);
  });

  it("should copy custom color and leaf type arrays", () => {
    const colors = ["#123456"];
    const leafTypes = ["ginkgo"];

    const { effect } = createEffect({
      colors,
      leafTypes,
    });

    expect(effect.colors).toEqual(colors);
    expect(effect.leafTypes).toEqual(leafTypes);
    expect(effect.colors).not.toBe(colors);
    expect(effect.leafTypes).not.toBe(leafTypes);
  });

  it("should use canvas fallback dimensions when bounds are unavailable", () => {
    const canvas = {
      clientWidth: 320,
      clientHeight: 240,
      width: 640,
      height: 480,
    };

    const effect = new AutumnEffect({
      canvas,
      random: () => 0.5,
    });

    expect(effect.width).toBe(320);
    expect(effect.height).toBe(240);
  });

  it("should use canvas dimensions when client dimensions are unavailable", () => {
    const canvas = {
      width: 640,
      height: 480,
    };

    const effect = new AutumnEffect({
      canvas,
      random: () => 0.5,
    });

    expect(effect.width).toBe(640);
    expect(effect.height).toBe(480);
  });

  it("should reject a missing canvas", () => {
    expect(() => new AutumnEffect()).toThrow(TypeError);
  });

  it.each([0, -1, 101, NaN, Infinity])(
    "should reject invalid intensity: %s",
    (intensity) => {
      expect(() =>
        createEffect({ intensity })
      ).toThrow(RangeError);
    }
  );

  it.each([0, -1, NaN, Infinity])(
    "should reject invalid speed: %s",
    (speed) => {
      expect(() =>
        createEffect({ speed })
      ).toThrow(RangeError);
    }
  );

  it.each([NaN, Infinity, -Infinity])(
    "should reject invalid wind: %s",
    (wind) => {
      expect(() =>
        createEffect({ wind })
      ).toThrow(RangeError);
    }
  );

  it.each([0, -1, 1.5, NaN, Infinity])(
    "should reject invalid maxParticles: %s",
    (maxParticles) => {
      expect(() =>
        createEffect({ maxParticles })
      ).toThrow(RangeError);
    }
  );

  it("should reject a non-function random source", () => {
    expect(() =>
      createEffect({ random: 123 })
    ).toThrow(TypeError);
  });

  it.each([
    [],
    ["   "],
    [123],
    [null],
    "not-an-array",
    null,
  ])("should reject invalid colors: %s", (colors) => {
    expect(() =>
      createEffect({ colors })
    ).toThrow(TypeError);
  });

  it.each([
    [],
    ["invalid"],
    ["maple", "invalid"],
    [123],
    "not-an-array",
    null,
  ])("should reject invalid leaf types: %s", (leafTypes) => {
    expect(() =>
      createEffect({ leafTypes })
    ).toThrow(TypeError);
  });
});

// --------------------------------------------------
// PARTICLE CREATION
// --------------------------------------------------

describe("AutumnEffect createParticle", () => {
  it("should create a leaf using the current dimensions", () => {
    const { effect } = createEffect();

    effect.createParticle();

    expect(mocks.createAutumnLeaf).toHaveBeenCalledWith({
      width: 800,
      height: 600,
      random: expect.any(Function),
      leafTypes: expect.any(Array),
    });
  });

  it("should scale generated leaf size", () => {
    const { effect } = createEffect();

    const particle = effect.createParticle();

    expect(particle.size).toBeCloseTo(6.8);
  });

  it("should preserve base velocity values", () => {
    const { effect } = createEffect();

    const particle = effect.createParticle();

    expect(particle.baseVx).toBe(10);
    expect(particle.baseVy).toBe(20);
  });

  it("should apply speed and wind to particle motion", () => {
    const { effect } = createEffect({
      speed: 2,
      wind: 5,
    });

    const particle = effect.createParticle();

    expect(particle.vx).toBe(25);
    expect(particle.vy).toBe(40);
  });

  it("should apply random width variation", () => {
    const { effect } = createEffect();

    const particle = effect.createParticle();

    expect(particle.widthScale).toBeCloseTo(0.895);
  });

  it("should select a color from the configured palette", () => {
    const { effect } = createEffect({
      colors: ["#111111"],
    });

    const particle = effect.createParticle();

    expect(particle.color).toBe("#111111");
  });

  it("should select a leaf type from the configured types", () => {
    const { effect } = createEffect({
      leafTypes: ["oak"],
    });

    const particle = effect.createParticle();

    expect(particle.leafType).toBe("oak");
  });
});

// --------------------------------------------------
// INTENSITY
// --------------------------------------------------

describe("AutumnEffect setIntensity", () => {
  it("should increase the particle count", () => {
    const { effect } = createEffect({
      maxParticles: 100,
      intensity: 25,
    });

    effect.setIntensity(75);

    expect(effect.intensity).toBe(75);
    expect(effect.particleCount).toBe(75);
  });

  it("should decrease the particle count", () => {
    const { effect } = createEffect({
      maxParticles: 100,
      intensity: 80,
    });

    effect.setIntensity(30);

    expect(effect.intensity).toBe(30);
    expect(effect.particleCount).toBe(30);
  });

  it("should render after changing intensity", () => {
    const { effect } = createEffect();

    effect.setIntensity(70);

    expect(effect.system.renderCalls).toBe(1);
  });

  it("should not exceed the particle limit", () => {
    const { effect } = createEffect({
      maxParticles: 20,
      intensity: 100,
    });

    effect.setIntensity(100);

    expect(effect.particleCount).toBe(20);
  });

  it("should round the target particle count", () => {
    const { effect } = createEffect({
      maxParticles: 101,
      intensity: 20,
    });

    effect.setIntensity(50);

    expect(effect.particleCount).toBe(51);
  });

  it.each([0, -1, 101, NaN, Infinity])(
    "should reject invalid intensity: %s",
    (intensity) => {
      const { effect } = createEffect();

      expect(() =>
        effect.setIntensity(intensity)
      ).toThrow(RangeError);
    }
  );
});

// --------------------------------------------------
// SPEED AND WIND
// --------------------------------------------------

describe("AutumnEffect motion settings", () => {
  it("should update particle velocities when speed changes", () => {
    const { effect } = createEffect();

    effect.setSpeed(2);

    for (const particle of effect.system.engine.particles) {
      expect(particle.vx).toBe(20);
      expect(particle.vy).toBe(40);
    }
  });

  it("should preserve base velocities when speed changes repeatedly", () => {
    const { effect } = createEffect();

    effect.setSpeed(2);
    effect.setSpeed(3);

    const particle = effect.system.engine.particles[0];

    expect(particle.vx).toBe(30);
    expect(particle.vy).toBe(60);
  });

  it("should apply wind to horizontal velocity", () => {
    const { effect } = createEffect();

    effect.setWind(15);

    for (const particle of effect.system.engine.particles) {
      expect(particle.vx).toBe(25);
      expect(particle.vy).toBe(20);
    }
  });

  it("should support negative wind", () => {
    const { effect } = createEffect();

    effect.setWind(-15);

    expect(effect.system.engine.particles[0].vx).toBe(-5);
  });

  it("should reject invalid speed", () => {
    const { effect } = createEffect();

    expect(() => effect.setSpeed(0)).toThrow(RangeError);
    expect(() => effect.setSpeed(-1)).toThrow(RangeError);
    expect(() => effect.setSpeed(NaN)).toThrow(RangeError);
    expect(() => effect.setSpeed(Infinity)).toThrow(RangeError);
  });

  it("should reject non-finite wind", () => {
    const { effect } = createEffect();

    expect(() => effect.setWind(NaN)).toThrow(RangeError);
    expect(() => effect.setWind(Infinity)).toThrow(RangeError);
  });
});

// --------------------------------------------------
// COLORS AND LEAF TYPES
// --------------------------------------------------

describe("AutumnEffect appearance settings", () => {
  it("should update the color palette", () => {
    const { effect } = createEffect({
      colors: ["#111111"],
    });

    effect.setColors(["#222222"]);

    expect(effect.colors).toEqual(["#222222"]);
    expect(effect.system.engine.particles.every(
      (particle) => particle.color === "#222222"
    )).toBe(true);
  });

  it("should render after changing colors", () => {
    const { effect } = createEffect();

    effect.setColors(["#123456"]);

    expect(effect.system.renderCalls).toBe(1);
  });

  it("should copy the supplied colors array", () => {
    const { effect } = createEffect();

    const colors = ["#123456"];
    effect.setColors(colors);

    expect(effect.colors).not.toBe(colors);
  });

  it("should update all particle leaf types", () => {
    const { effect } = createEffect();

    effect.setLeafTypes(["ginkgo"]);

    expect(effect.leafTypes).toEqual(["ginkgo"]);

    expect(effect.system.engine.particles.every(
      (particle) => particle.leafType === "ginkgo"
    )).toBe(true);
  });

  it("should render after changing leaf types", () => {
    const { effect } = createEffect();

    effect.setLeafTypes(["oak"]);

    expect(effect.system.renderCalls).toBe(1);
  });

  it("should copy the supplied leaf types array", () => {
    const { effect } = createEffect();

    const leafTypes = ["oak"];
    effect.setLeafTypes(leafTypes);

    expect(effect.leafTypes).not.toBe(leafTypes);
  });

  it("should reject invalid color updates", () => {
    const { effect } = createEffect();

    expect(() => effect.setColors([])).toThrow(TypeError);
    expect(() => effect.setColors([""])).toThrow(TypeError);
    expect(() => effect.setColors([123])).toThrow(TypeError);
  });

  it("should reject invalid leaf type updates", () => {
    const { effect } = createEffect();

    expect(() => effect.setLeafTypes([])).toThrow(TypeError);
    expect(() => effect.setLeafTypes(["invalid"])).toThrow(TypeError);
  });
});

// --------------------------------------------------
// PARTICLE UPDATES AND COLLISIONS
// --------------------------------------------------

describe("AutumnEffect updateParticles", () => {
  it("should check collisions using viewport coordinates", () => {
    const { effect } = createEffect();

    effect.canvas.getBoundingClientRect.mockReturnValue({
      width: 800,
      height: 600,
      left: 100,
      top: 200,
    });

    const particle = createParticle({
      x: 150,
      y: 160,
    });

    effect.system.engine.particles = [particle];

    effect.updateParticles(0.1);

    expect(mocks.handleParticleCollision).toHaveBeenCalledWith(
      expect.objectContaining({
        x: 250,
        y: 360,
      }),
      249,
      358
    );
  });

  it("should not check collisions when delta time is zero", () => {
    const { effect } = createEffect();

    effect.system.engine.particles = [createParticle()];

    effect.updateParticles(0);

    expect(mocks.handleParticleCollision).not.toHaveBeenCalled();
  });

  it("should not check collisions for invalid delta time", () => {
    const { effect } = createEffect();

    effect.system.engine.particles = [createParticle()];

    effect.updateParticles(NaN);

    expect(mocks.handleParticleCollision).not.toHaveBeenCalled();
  });

  it("should replace a particle when it lands on a surface", () => {
    const { effect } = createEffect();

    const particle = createParticle({
      x: 100,
      y: 200,
    });

    effect.system.engine.particles = [particle];

    mocks.handleParticleCollision.mockReturnValue(true);

    effect.updateParticles(0.1);

    expect(particle.reset).toHaveBeenCalledTimes(1);

    const replacement = particle.reset.mock.calls[0][0];

    expect(replacement.y).toBe(-replacement.size);
  });

  it("should wrap a particle beyond the left edge", () => {
    const { effect } = createEffect();

    const particle = createParticle({
      x: -15,
      size: 10,
    });

    effect.system.engine.particles = [particle];

    effect.updateParticles(0);

    expect(particle.x).toBe(810);
  });

  it("should wrap a particle beyond the right edge", () => {
    const { effect } = createEffect();

    const particle = createParticle({
      x: 815,
      size: 10,
    });

    effect.system.engine.particles = [particle];

    effect.updateParticles(0);

    expect(particle.x).toBe(-10);
  });

  it("should recycle a particle that reaches the bottom", () => {
    const { effect } = createEffect();

    const particle = createParticle({
      x: 100,
      y: 620,
      size: 10,
    });

    effect.system.engine.particles = [particle];

    effect.updateParticles(0);

    expect(particle.reset).toHaveBeenCalledTimes(1);

    const replacement = particle.reset.mock.calls[0][0];

    expect(replacement.y).toBe(-replacement.size);
  });

  it("should not recycle a particle that remains inside the canvas", () => {
    const { effect } = createEffect();

    const particle = createParticle({
      x: 100,
      y: 300,
      size: 10,
    });

    effect.system.engine.particles = [particle];

    effect.updateParticles(0);

    expect(particle.reset).not.toHaveBeenCalled();
  });
});

// --------------------------------------------------
// RESIZE
// --------------------------------------------------

describe("AutumnEffect resize", () => {
  it("should update stored dimensions", () => {
    const { effect } = createEffect();

    effect.resize(1200, 900);

    expect(effect.width).toBe(1200);
    expect(effect.height).toBe(900);
  });

  it("should resize the particle system", () => {
    const { effect } = createEffect();

    effect.resize(1200, 900);

    expect(effect.system.resizeCalls).toEqual([
      [800, 600],
      [1200, 900],
    ]);
  });

  it.each([
    [0, 100],
    [100, 0],
    [-1, 100],
    [100, -1],
    [NaN, 100],
    [100, NaN],
    [Infinity, 100],
  ])("should reject invalid dimensions", (width, height) => {
    const { effect } = createEffect();

    expect(() =>
      effect.resize(width, height)
    ).toThrow(RangeError);
  });

  it("should reject resize after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() =>
      effect.resize(500, 500)
    ).toThrow("AutumnEffect has been destroyed");
  });
});

// --------------------------------------------------
// LIFECYCLE
// --------------------------------------------------

describe("AutumnEffect lifecycle", () => {
  it("should start the particle system", () => {
    const { effect } = createEffect();

    effect.start();

    expect(effect.system.startCalls).toBe(1);
    expect(effect.isRunning).toBe(true);
  });

  it("should pause the particle system", () => {
    const { effect } = createEffect();

    effect.pause();

    expect(effect.system.pauseCalls).toBe(1);
    expect(effect.isPaused).toBe(true);
  });

  it("should resume the particle system", () => {
    const { effect } = createEffect();

    effect.resume();

    expect(effect.system.resumeCalls).toBe(1);
    expect(effect.isRunning).toBe(true);
  });

  it("should stop the particle system", () => {
    const { effect } = createEffect();

    effect.stop();

    expect(effect.system.stopCalls).toBe(1);
    expect(effect.isRunning).toBe(false);
  });

  it("should destroy the particle system", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(effect.system.destroyCalls).toBe(1);
    expect(effect.isDestroyed).toBe(true);
  });

  it("should make destroy idempotent", () => {
    const { effect } = createEffect();

    effect.destroy();
    effect.destroy();

    expect(effect.system.destroyCalls).toBe(1);
  });

  it("should not pause after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();
    effect.pause();

    expect(effect.system.pauseCalls).toBe(0);
  });

  it("should reject start after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.start()).toThrow(
      "AutumnEffect has been destroyed"
    );
  });

  it("should reject resume after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.resume()).toThrow(
      "AutumnEffect has been destroyed"
    );
  });

  it("should not stop the system after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();
    effect.stop();

    expect(effect.system.stopCalls).toBe(0);
  });
});

// --------------------------------------------------
// GETTERS
// --------------------------------------------------

describe("AutumnEffect getters", () => {
  it("should expose particle count", () => {
    const { effect } = createEffect({
      intensity: 20,
    });

    expect(effect.particleCount).toBe(40);
  });

  it("should expose running state", () => {
    const { effect } = createEffect();

    expect(effect.isRunning).toBe(false);

    effect.start();

    expect(effect.isRunning).toBe(true);
  });

  it("should expose paused state", () => {
    const { effect } = createEffect();

    expect(effect.isPaused).toBe(false);

    effect.pause();

    expect(effect.isPaused).toBe(true);
  });
});
