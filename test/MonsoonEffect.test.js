
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../src/core/ParticleSystem.js", () => ({
  ParticleSystem: vi.fn().mockImplementation(function ParticleSystemMock(options) {
    const system = {
      particles: [],
      particleCount: 0,
      isRunning: false,
      isPaused: false,

      addParticle: vi.fn((particle) => {
        system.particles.push(particle);
        system.particleCount = system.particles.length;
      }),

      clear: vi.fn(() => {
        system.particles = [];
        system.particleCount = 0;
      }),

      render: vi.fn(),

      resize: vi.fn(),

      start: vi.fn(() => {
        system.isRunning = true;
        system.isPaused = false;
      }),

      pause: vi.fn(() => {
        system.isPaused = true;
        system.isRunning = false;
      }),

      resume: vi.fn(() => {
        system.isPaused = false;
        system.isRunning = true;
      }),

      stop: vi.fn(() => {
        system.isRunning = false;
        system.isPaused = false;
      }),

      destroy: vi.fn(),
    };

    system.options = options;

    return system;
  }),
}));

vi.mock("../src/seasons/MonsoonRegistry.js", () => ({
  monsoonRegistry: {
    handleParticleCollision: vi.fn(() => false),
  },
}));

import { ParticleSystem } from "../src/core/ParticleSystem.js";

import { monsoonRegistry } from "../src/seasons/MonsoonRegistry.js";

import {
  MonsoonEffect,
} from "../src/seasons/MonsoonEffect.js";

function createCanvas(width = 800, height = 600) {
  return {
    width,
    height,
    clientWidth: width,
    clientHeight: height,

    getContext: vi.fn(() => ({})),

    getBoundingClientRect: vi.fn(() => ({
      width,
      height,
    })),
  };
}

function createEffect(options = {}) {
  const canvas = createCanvas();

  const effect = new MonsoonEffect({
    canvas,
    random: () => 0.5,
    ...options,
  });

  return { effect, canvas };
}

describe("MonsoonEffect constructor", () => {
  it("creates a ParticleSystem", () => {
    const { effect } = createEffect();

    expect(ParticleSystem).toHaveBeenCalledOnce();
    expect(effect.system).toBeDefined();
  });

  it("uses the default configuration", () => {
    const { effect } = createEffect();

    expect(effect.intensity).toBe(50);
    expect(effect.speed).toBe(1);
    expect(effect.wind).toBe(0);
    expect(effect.maxParticles).toBe(250);
  });

  it("copies custom colors and particle types", () => {
    const colors = ["#123456"];
    const particleTypes = ["rain", "mist"];

    const { effect } = createEffect({
      colors,
      particleTypes,
    });

    expect(effect.colors).toEqual(colors);
    expect(effect.particleTypes).toEqual(particleTypes);

    expect(effect.colors).not.toBe(colors);
    expect(effect.particleTypes).not.toBe(particleTypes);
  });

  it("rejects an invalid canvas", () => {
    expect(() => new MonsoonEffect()).toThrow(TypeError);

    expect(() =>
      new MonsoonEffect({
        canvas: {},
      }),
    ).toThrow(TypeError);
  });

  it("rejects intensity outside its allowed range", () => {
    for (const intensity of [0, 101, NaN, Infinity]) {
      expect(() =>
        createEffect({ intensity }),
      ).toThrow(RangeError);
    }
  });

  it("rejects invalid speed", () => {
    for (const speed of [0, -1, NaN, Infinity]) {
      expect(() =>
        createEffect({ speed }),
      ).toThrow(RangeError);
    }
  });

  it("rejects wind outside its allowed range", () => {
    for (const wind of [-101, 101, NaN, Infinity]) {
      expect(() =>
        createEffect({ wind }),
      ).toThrow(RangeError);
    }
  });

  it("rejects invalid maxParticles", () => {
    for (const maxParticles of [0, -1, 1.5, NaN]) {
      expect(() =>
        createEffect({ maxParticles }),
      ).toThrow(RangeError);
    }
  });

  it("rejects an invalid random source", () => {
    expect(() =>
      createEffect({ random: 10 }),
    ).toThrow(TypeError);
  });

  it("rejects empty or invalid colors", () => {
    expect(() =>
      createEffect({ colors: [] }),
    ).toThrow(TypeError);

    expect(() =>
      createEffect({ colors: ["#FFFFFF", ""] }),
    ).toThrow(TypeError);
  });

  it("rejects unsupported particle types", () => {
    expect(() =>
      createEffect({ particleTypes: ["snow"] }),
    ).toThrow(TypeError);

    expect(() =>
      createEffect({ particleTypes: [] }),
    ).toThrow(TypeError);
  });
});

describe("MonsoonEffect particle generation", () => {
  it("populates particles according to intensity", () => {
    const { effect } = createEffect({
      maxParticles: 100,
      intensity: 50,
    });

    expect(effect.particleCount).toBe(50);
  });

  it("creates at least one particle at minimum intensity", () => {
    const { effect } = createEffect({
      maxParticles: 10,
      intensity: 1,
    });

    expect(effect.particleCount).toBe(1);
  });

  it("respects the maximum particle count", () => {
    const { effect } = createEffect({
      maxParticles: 40,
      intensity: 100,
    });

    expect(effect.particleCount).toBe(40);
  });

  it("does not populate after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.populate()).not.toThrow();
  });

  it("clears and renders when repopulating", () => {
    const { effect } = createEffect();

    effect.populate();

    expect(effect.system.clear).toHaveBeenCalled();
    expect(effect.system.render).toHaveBeenCalled();
  });

  it("uses configured colors for generated particles", () => {
    const { effect } = createEffect({
      colors: ["#123456"],
    });

    for (const particle of effect.system.particles) {
      expect(particle.color).toBe("#123456");
    }
  });
});

describe("MonsoonEffect wind", () => {
  it("calculates the wind factor", () => {
    const { effect } = createEffect({
      wind: 50,
    });

    expect(effect.getWindFactor()).toBe(0.5);
  });

  it("applies wind to rain particles", () => {
    const { effect } = createEffect({
      wind: 50,
    });

    const particle = effect.createParticle("rain");
    const expected = particle.baseMotionX + 0.5 * 210;

    effect.applyWind(particle);

    expect(particle.motionX).toBe(expected);
    expect(particle.windAngle).toBeTypeOf("number");
  });

  it("applies wind to drizzle particles", () => {
    const { effect } = createEffect({
      wind: 50,
    });

    const particle = effect.createParticle("drizzle");

    expect(particle.motionX).toBe(
      particle.baseMotionX + 0.5 * 85,
    );
  });

  it("applies wind to mist particles", () => {
    const { effect } = createEffect({
      wind: 50,
    });

    const particle = effect.createParticle("mist");

    expect(particle.motionX).toBe(
      particle.baseMotionX + 0.5 * 30,
    );
  });

  it("does not modify splash horizontal motion when applying wind", () => {
    const { effect } = createEffect({ particleTypes: ["splash"] });

    const particle = effect.createParticle("splash");
    const originalMotionX = particle.motionX;

    effect.setWind(100);

    const splash = effect.system.particles.find(
      (item) => item.type === "splash",
    );

    expect(splash.motionX).toBe(originalMotionX);
  });

  it("updates existing particles when wind changes", () => {
    const { effect } = createEffect();

    const rain = effect.system.particles.find(
      (particle) => particle.type === "rain",
    );

    effect.setWind(100);

    expect(rain.motionX).toBe(
      rain.baseMotionX + effect.getWindFactor() * 210,
    );
  });

  it("updates gust targets over time", () => {
    const { effect } = createEffect();

    effect.gustTimer = 0;

    effect.updateWind(0.1);

    expect(effect.gustTarget).toBeGreaterThanOrEqual(-0.3);
    expect(effect.gustTarget).toBeLessThanOrEqual(0.3);
    expect(effect.gustTimer).toBeGreaterThanOrEqual(3);
    expect(effect.gustTimer).toBeLessThanOrEqual(7);
  });
});

describe("MonsoonEffect updates", () => {
  it("ignores invalid or non-positive delta time", () => {
    const { effect } = createEffect();

    const initialElapsed = effect.elapsed;

    effect.updateParticles(0);
    effect.updateParticles(-1);
    effect.updateParticles(NaN);
    effect.updateParticles(Infinity);

    expect(effect.elapsed).toBe(initialElapsed);
  });

  it("advances elapsed time using speed", () => {
    const { effect } = createEffect({
      speed: 2,
    });

    effect.updateParticles(0.02);

    expect(effect.elapsed).toBeCloseTo(0.04);
  });

  it("caps large frame delta time", () => {
    const { effect } = createEffect();

    effect.updateParticles(1);

    expect(effect.elapsed).toBeCloseTo(0.05);
  });

  it("does not update after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.updateParticles(0.016)).not.toThrow();
  });

  it("moves rain particles according to their motion", () => {
    const { effect } = createEffect({
      particleTypes: ["rain"],
      wind: 10,
    });

    const rain = effect.system.particles[0];

    const initialX = rain.x;
    const initialY = rain.y;

    effect.updateParticles(0.01);

    expect(rain.y).toBeGreaterThan(initialY);
    expect(rain.x).not.toBe(initialX);
  });

  it("moves drizzle particles downward", () => {
    const { effect } = createEffect({
      particleTypes: ["drizzle"],
    });

    const drizzle = effect.system.particles[0];
    const initialY = drizzle.y;

    effect.updateParticles(0.01);

    expect(drizzle.y).toBeGreaterThan(initialY);
  });

  it("ages particles during updates", () => {
    const { effect } = createEffect({
      particleTypes: ["rain"],
    });

    const particle = effect.system.particles[0];

    effect.updateParticles(0.02);

    expect(particle.age).toBeCloseTo(0.02);
  });

  it("recycles rain particles after ground impact", () => {
    const { effect } = createEffect({
      particleTypes: ["rain"],
    });

    const original = effect.system.particles[0];

    original.y = effect.height - 1;
    original.motionY = 1050;

    effect.updateParticles(0.05);

    expect(effect.system.particles[0]).not.toBe(original);
    expect(effect.system.particles[0].type).toBe("rain");
  });

  it("recycles rain into splash when splash is enabled", () => {
    const { effect } = createEffect({
      particleTypes: ["rain", "splash"],
    });

    const original = effect.system.particles[0];

    original.y = effect.height - 1;
    original.motionY = 1050;

    effect.updateParticles(0.05);

    expect(effect.system.particles[0]).not.toBe(original);
    expect(effect.system.particles[0].type).toBe("splash");
  });

  it("recycles expired splash particles", () => {
    const { effect } = createEffect({
      particleTypes: ["splash"],
    });

    const splash = effect.system.particles[0];

    splash.age = splash.duration;
    effect.updateParticles(0.01);

    expect(effect.system.particles[0]).not.toBe(splash);
    expect(effect.system.particles[0].type).toBe("rain");
  });

  it("updates splash vertical acceleration", () => {
    const { effect } = createEffect({
      particleTypes: ["splash"],
    });

    const splash = effect.system.particles[0];
    const initialMotionY = splash.motionY;

    effect.updateParticles(0.02);

    expect(splash.motionY).toBeGreaterThan(initialMotionY);
  });

  it("recycles expired mist particles", () => {
    const { effect } = createEffect({
      particleTypes: ["mist"],
    });

    const mist = effect.system.particles[0];

    mist.age = mist.duration;
    effect.updateParticles(0.01);

    expect(effect.system.particles[0]).not.toBe(mist);
    expect(effect.system.particles[0].type).toBe("mist");
  });

  it("fades mist opacity during its lifetime", () => {
    const { effect } = createEffect({
      particleTypes: ["mist"],
    });

    const mist = effect.system.particles[0];
    const initialOpacity = mist.opacity;

    effect.updateParticles(0.02);

    expect(mist.opacity).toBeLessThanOrEqual(initialOpacity);
  });

  it("handles registered surface collisions", () => {
    const { effect } = createEffect({
      particleTypes: ["rain"],
    });

    const rain = effect.system.particles[0];

    vi.mocked(monsoonRegistry.handleParticleCollision)
      .mockReturnValueOnce(true);

    const original = rain;

    effect.updateParticles(0.01);

    expect(
      monsoonRegistry.handleParticleCollision,
    ).toHaveBeenCalled();

    expect(effect.system.particles[0]).not.toBe(original);
  });

  it("does not check surface collisions for splash particles", () => {
    const { effect } = createEffect({
      particleTypes: ["splash"],
    });

    monsoonRegistry.handleParticleCollision.mockClear();

    effect.updateParticles(0.01);

    expect(
      monsoonRegistry.handleParticleCollision,
    ).not.toHaveBeenCalled();
  });
});

describe("MonsoonEffect configuration", () => {
  it("updates intensity and repopulates particles", () => {
    const { effect } = createEffect({
      maxParticles: 100,
    });

    effect.setIntensity(80);

    expect(effect.intensity).toBe(80);
    expect(effect.particleCount).toBe(80);
  });

  it("rejects invalid intensity updates", () => {
    const { effect } = createEffect();

    expect(() => effect.setIntensity(0)).toThrow(RangeError);
    expect(() => effect.setIntensity(101)).toThrow(RangeError);
  });

  it("updates speed", () => {
    const { effect } = createEffect();

    effect.setSpeed(2.5);

    expect(effect.speed).toBe(2.5);
  });

  it("rejects invalid speed updates", () => {
    const { effect } = createEffect();

    expect(() => effect.setSpeed(0)).toThrow(RangeError);
  });

  it("updates colors of existing particles", () => {
    const { effect } = createEffect();

    effect.setColors(["#ABCDEF"]);

    for (const particle of effect.system.particles) {
      expect(particle.color).toBe("#ABCDEF");
    }

    expect(effect.system.render).toHaveBeenCalled();
  });

  it("rejects invalid color updates", () => {
    const { effect } = createEffect();

    expect(() => effect.setColors([])).toThrow(TypeError);
    expect(() => effect.setColors([""])).toThrow(TypeError);
  });

  it("updates particle types and repopulates", () => {
    const { effect } = createEffect();

    effect.setParticleTypes(["mist"]);

    expect(effect.particleTypes).toEqual(["mist"]);

    expect(
      effect.system.particles.every(
        (particle) => particle.type === "mist",
      ),
    ).toBe(true);
  });

  it("rejects invalid particle type updates", () => {
    const { effect } = createEffect();

    expect(() => effect.setParticleTypes([])).toThrow(TypeError);
    expect(() => effect.setParticleTypes(["snow"])).toThrow(TypeError);
  });
});

describe("MonsoonEffect resizing", () => {
  it("initializes dimensions from the canvas", () => {
    const { effect } = createEffect();

    expect(effect.width).toBe(800);
    expect(effect.height).toBe(600);
  });

  it("uses explicit dimensions when resizing", () => {
    const { effect } = createEffect();

    effect.resize(1200, 900);

    expect(effect.width).toBe(1200);
    expect(effect.height).toBe(900);
    expect(effect.system.resize).toHaveBeenCalledWith(1200, 900);
  });

  it("scales existing particle positions during resize", () => {
    const { effect } = createEffect();

    const particle = effect.system.particles[0];

    particle.x = 100;
    particle.y = 200;

    effect.resize(1600, 1200);

    expect(particle.x).toBe(200);
    expect(particle.y).toBe(400);
  });

  it("renders after resizing existing particles", () => {
    const { effect } = createEffect();

    effect.system.render.mockClear();

    effect.resize(1600, 1200);

    expect(effect.system.render).toHaveBeenCalled();
  });

  it("rejects resizing after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.resize(100, 100)).toThrow(Error);
  });
});

describe("MonsoonEffect lifecycle", () => {
  it("starts the particle system", () => {
    const { effect } = createEffect();

    effect.start();

    expect(effect.system.isRunning).toBe(true);
  });

  it("pauses the particle system", () => {
    const { effect } = createEffect();

    effect.pause();

    expect(effect.system.isPaused).toBe(true);
  });

  it("resumes the particle system", () => {
    const { effect } = createEffect();

    effect.resume();

    expect(effect.system.isRunning).toBe(true);
  });

  it("stops the particle system", () => {
    const { effect } = createEffect();

    effect.start();
    effect.stop();

    expect(effect.system.isRunning).toBe(false);
  });

  it("destroys the particle system", () => {
    const { effect } = createEffect();
    const system = effect.system;

    effect.destroy();

    expect(system.destroy).toHaveBeenCalledOnce();
    expect(effect.destroyed).toBe(true);
    expect(effect.system).toBeNull();
    expect(effect.canvas).toBeNull();
  });

  it("allows destroy to be called more than once", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.destroy()).not.toThrow();
  });

  it("rejects start after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.start()).toThrow(Error);
  });

  it("rejects resume after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.resume()).toThrow(Error);
  });

  it("makes pause and stop safe after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(() => effect.pause()).not.toThrow();
    expect(() => effect.stop()).not.toThrow();
  });

  it("reports safe state values after destruction", () => {
    const { effect } = createEffect();

    effect.destroy();

    expect(effect.particleCount).toBe(0);
    expect(effect.isRunning).toBe(false);
    expect(effect.isPaused).toBe(false);
  });
});
