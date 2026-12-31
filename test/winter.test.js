
import { describe, it, expect, vi } from "vitest";

import {
  WINTER_PARTICLE_TYPES,
  WINTER_COLORS,
  createSnowflake,
  drawSnowflake,
} from "../src/seasons/winter.js";

import { Particle } from "../src/core/Particle.js";

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),

    globalAlpha: 1,
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 1,
    lineCap: "",
    lineJoin: "",
  };
}

function createDrawableParticle(overrides = {}) {
  return {
    x: 100,
    y: 150,
    size: 5,
    opacity: 0.8,
    rotation: 0.5,
    color: "#FFFFFF",
    type: "classic",
    ...overrides,
  };
}

describe("Winter constants", () => {
  it("exports the supported particle types", () => {
    expect(WINTER_PARTICLE_TYPES).toEqual([
      "classic",
      "dendritic",
      "stellar",
      "soft",
    ]);
  });

  it("exports the winter color palette", () => {
    expect(WINTER_COLORS).toEqual([
      "#FFFFFF",
      "#E2E8F0",
      "#DBEAFE",
      "#F0F9FF",
    ]);
  });
});

describe("createSnowflake", () => {
  it("creates a Particle instance", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(particle).toBeInstanceOf(Particle);
  });

  it("creates particles inside the supplied canvas dimensions", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(particle.x).toBe(400);
    expect(particle.y).toBe(300);
  });

  it("assigns a valid winter color", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(WINTER_COLORS).toContain(particle.color);
  });

  it("assigns a supported particle type", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(WINTER_PARTICLE_TYPES).toContain(particle.type);
  });

  it("uses the default particle type collection", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0,
    });

    expect(particle.type).toBe("classic");
  });

  it("allows selecting a specific particle type", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0,
      particleTypes: ["stellar"],
    });

    expect(particle.type).toBe("stellar");
  });

  it("selects a particle type using the random source", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.75,
      particleTypes: ["classic", "dendritic", "stellar", "soft"],
    });

    expect(particle.type).toBe("soft");
  });

  it("uses the soft particle size range", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
      particleTypes: ["soft"],
    });

    expect(particle.size).toBe(2);
  });

  it("uses the standard particle size range for classic flakes", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
      particleTypes: ["classic"],
    });

    expect(particle.size).toBe(4);
  });

  it("uses the standard particle size range for dendritic flakes", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
      particleTypes: ["dendritic"],
    });

    expect(particle.size).toBe(4);
  });

  it("uses the standard particle size range for stellar flakes", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
      particleTypes: ["stellar"],
    });

    expect(particle.size).toBe(4);
  });

  it("generates horizontal velocity within the configured range", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(particle.vx).toBe(0);
  });

  it("generates vertical velocity within the configured range", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(particle.vy).toBe(40);
  });

  it("generates opacity within the configured range", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(particle.opacity).toBeCloseTo(0.65);
  });

  it("generates rotation within one full revolution", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(particle.rotation).toBeCloseTo(Math.PI);
  });

  it("generates rotation speed within the configured range", () => {
    const particle = createSnowflake({
      width: 800,
      height: 600,
      random: () => 0.5,
    });

    expect(particle.rotationSpeed).toBe(0);
  });

  it("supports custom random sources", () => {
    const random = vi.fn(() => 0.5);

    createSnowflake({
      width: 800,
      height: 600,
      random,
      particleTypes: ["classic"],
    });

    expect(random).toHaveBeenCalled();
  });

  it("rejects zero width", () => {
    expect(() =>
      createSnowflake({
        width: 0,
        height: 600,
      }),
    ).toThrow(RangeError);
  });

  it("rejects negative width", () => {
    expect(() =>
      createSnowflake({
        width: -100,
        height: 600,
      }),
    ).toThrow(RangeError);
  });

  it("rejects non-finite width", () => {
    expect(() =>
      createSnowflake({
        width: NaN,
        height: 600,
      }),
    ).toThrow(RangeError);
  });

  it("rejects zero height", () => {
    expect(() =>
      createSnowflake({
        width: 800,
        height: 0,
      }),
    ).toThrow(RangeError);
  });

  it("rejects negative height", () => {
    expect(() =>
      createSnowflake({
        width: 800,
        height: -100,
      }),
    ).toThrow(RangeError);
  });

  it("rejects non-finite height", () => {
    expect(() =>
      createSnowflake({
        width: 800,
        height: Infinity,
      }),
    ).toThrow(RangeError);
  });

  it("rejects a non-function random source", () => {
    expect(() =>
      createSnowflake({
        width: 800,
        height: 600,
        random: 123,
      }),
    ).toThrow(TypeError);
  });

  it.each([
    [],
    ["unknown"],
    ["classic", "unknown"],
    null,
    "classic",
  ])("rejects invalid particle types: %s", (particleTypes) => {
    expect(() =>
      createSnowflake({
        width: 800,
        height: 600,
        particleTypes,
      }),
    ).toThrow(TypeError);
  });
});

describe("drawSnowflake", () => {
  it("saves and restores canvas state", () => {
    const context = createContext();

    drawSnowflake(context, createDrawableParticle());

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("translates to the particle position", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        x: 120,
        y: 250,
      }),
    );

    expect(context.translate).toHaveBeenCalledWith(120, 250);
  });

  it("rotates according to particle rotation", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        rotation: 1.2,
      }),
    );

    expect(context.rotate).toHaveBeenCalledWith(1.2);
  });

  it("applies particle opacity", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        opacity: 0.45,
      }),
    );

    expect(context.globalAlpha).toBe(0.45);
  });

  it("applies particle color to stroke and fill", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        color: "#DBEAFE",
      }),
    );

    expect(context.strokeStyle).toBe("#DBEAFE");
    expect(context.fillStyle).toBe("#DBEAFE");
  });

  it("calculates line width based on particle size", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        size: 5,
      }),
    );

    expect(context.lineWidth).toBe(1);
  });

  it("enforces the minimum line width", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        size: 1,
      }),
    );

    expect(context.lineWidth).toBe(0.7);
  });

  it("uses rounded line caps and joins", () => {
    const context = createContext();

    drawSnowflake(context, createDrawableParticle());

    expect(context.lineCap).toBe("round");
    expect(context.lineJoin).toBe("round");
  });

  it("draws classic snowflakes by default", () => {
    const context = createContext();
    const particle = createDrawableParticle();

    delete particle.type;

    drawSnowflake(context, particle);

    expect(context.beginPath).toHaveBeenCalledOnce();
    expect(context.moveTo).toHaveBeenCalledTimes(6);
    expect(context.lineTo).toHaveBeenCalledTimes(6);
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("draws classic snowflakes with six arms", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        type: "classic",
      }),
    );

    expect(context.moveTo).toHaveBeenCalledTimes(6);
    expect(context.lineTo).toHaveBeenCalledTimes(6);
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("draws dendritic snowflakes with branching arms", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        type: "dendritic",
      }),
    );

    // Six main arms and four branches per arm.
    expect(context.moveTo).toHaveBeenCalledTimes(30);
    expect(context.lineTo).toHaveBeenCalledTimes(30);
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("draws stellar snowflakes with branching arms", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        type: "stellar",
      }),
    );

    // Six main arms and two branches per arm.
    expect(context.moveTo).toHaveBeenCalledTimes(18);
    expect(context.lineTo).toHaveBeenCalledTimes(18);
    expect(context.stroke).toHaveBeenCalledOnce();
  });

  it("draws soft snowflakes as circles", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        type: "soft",
        size: 3,
      }),
    );

    expect(context.beginPath).toHaveBeenCalledOnce();
    expect(context.arc).toHaveBeenCalledWith(
      0,
      0,
      3,
      0,
      Math.PI * 2,
    );
    expect(context.fill).toHaveBeenCalledOnce();
    expect(context.stroke).not.toHaveBeenCalled();
  });

  it("falls back to classic drawing for unknown particle types", () => {
    const context = createContext();

    drawSnowflake(
      context,
      createDrawableParticle({
        type: "unknown",
      }),
    );

    expect(context.moveTo).toHaveBeenCalledTimes(6);
    expect(context.lineTo).toHaveBeenCalledTimes(6);
    expect(context.stroke).toHaveBeenCalledOnce();
  });
});
