
import { describe, it, expect, vi, beforeEach } from "vitest";
import { SunRayRenderer } from "../src/seasons/SunRayRenderer.js";

function createGradient() {
  return {
    addColorStop: vi.fn(),
  };
}

function createContext() {
  const gradient = createGradient();

  return {
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    createRadialGradient: vi.fn(() => gradient),
    createLinearGradient: vi.fn(() => gradient),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    globalCompositeOperation: "source-over",
    globalAlpha: 1,
    fillStyle: null,
    gradient,
  };
}

describe("SunRayRenderer constructor", () => {
  it("creates a renderer instance", () => {
    const renderer = new SunRayRenderer();

    expect(renderer).toBeInstanceOf(SunRayRenderer);
  });

  it("uses the default configuration", () => {
    const renderer = new SunRayRenderer();

    expect(renderer.random).toBe(Math.random);
    expect(renderer.rayCount).toBe(7);
    expect(renderer.color).toBe("#FFD477");
    expect(renderer.intensity).toBe(0.65);
    expect(renderer.speed).toBe(1);
  });

  it("initializes dimensions and animation time", () => {
    const renderer = new SunRayRenderer();

    expect(renderer.width).toBe(0);
    expect(renderer.height).toBe(0);
    expect(renderer.time).toBe(0);
  });

  it("creates the configured number of rays", () => {
    const renderer = new SunRayRenderer({
      rayCount: 12,
    });

    expect(renderer.rays).toHaveLength(12);
  });

  it("accepts custom configuration", () => {
    const random = vi.fn(() => 0.5);

    const renderer = new SunRayRenderer({
      random,
      rayCount: 10,
      color: "#FFAA33",
      intensity: 0.8,
      speed: 2,
    });

    expect(renderer.random).toBe(random);
    expect(renderer.rayCount).toBe(10);
    expect(renderer.color).toBe("#FFAA33");
    expect(renderer.intensity).toBe(0.8);
    expect(renderer.speed).toBe(2);
  });

  it("rejects a non-function random source", () => {
    expect(
      () => new SunRayRenderer({ random: 123 }),
    ).toThrow(TypeError);
  });

  it.each([0, -1, 31, 1.5, NaN, Infinity])(
    "rejects invalid ray count: %s",
    (rayCount) => {
      expect(
        () => new SunRayRenderer({ rayCount }),
      ).toThrow(RangeError);
    },
  );

  it("accepts the minimum ray count", () => {
    const renderer = new SunRayRenderer({
      rayCount: 1,
    });

    expect(renderer.rays).toHaveLength(1);
  });

  it("accepts the maximum ray count", () => {
    const renderer = new SunRayRenderer({
      rayCount: 30,
    });

    expect(renderer.rays).toHaveLength(30);
  });

  it.each(["", "   ", null, 123])(
    "rejects invalid color: %s",
    (color) => {
      expect(
        () => new SunRayRenderer({ color }),
      ).toThrow(TypeError);
    },
  );

  it.each([-0.1, 1.1, NaN, Infinity, -Infinity])(
    "rejects invalid intensity: %s",
    (intensity) => {
      expect(
        () => new SunRayRenderer({ intensity }),
      ).toThrow(RangeError);
    },
  );

  it("accepts zero intensity", () => {
    const renderer = new SunRayRenderer({
      intensity: 0,
    });

    expect(renderer.intensity).toBe(0);
  });

  it("accepts maximum intensity", () => {
    const renderer = new SunRayRenderer({
      intensity: 1,
    });

    expect(renderer.intensity).toBe(1);
  });

  it.each([0, -1, NaN, Infinity, -Infinity])(
    "rejects invalid speed: %s",
    (speed) => {
      expect(
        () => new SunRayRenderer({ speed }),
      ).toThrow(RangeError);
    },
  );
});

describe("SunRayRenderer.randomBetween", () => {
  it("returns the minimum when random returns zero", () => {
    const renderer = new SunRayRenderer({
      random: () => 0,
    });

    expect(renderer.randomBetween(10, 20)).toBe(10);
  });

  it("returns the maximum when random returns one", () => {
    const renderer = new SunRayRenderer({
      random: () => 1,
    });

    expect(renderer.randomBetween(10, 20)).toBe(20);
  });

  it("returns the midpoint when random returns 0.5", () => {
    const renderer = new SunRayRenderer({
      random: () => 0.5,
    });

    expect(renderer.randomBetween(10, 20)).toBe(15);
  });
});

describe("SunRayRenderer.createRays", () => {
  it("creates the configured number of rays", () => {
    const renderer = new SunRayRenderer({
      rayCount: 9,
    });

    expect(renderer.rays).toHaveLength(9);
  });

  it("creates rays with all required properties", () => {
    const renderer = new SunRayRenderer({
      rayCount: 3,
      random: () => 0.5,
    });

    for (const ray of renderer.rays) {
      expect(ray).toEqual({
        originX: 0.5,
        angle: 0,
        width: 0.0825,
        length: 1.05,
        opacity: 0.0725,
        phase: Math.PI,
        frequency: 0.55,
        movement: 0.0165,
      });
    }
  });

  it("keeps generated ray properties within configured ranges", () => {
    const renderer = new SunRayRenderer({
      rayCount: 20,
      random: () => 0.5,
    });

    for (const ray of renderer.rays) {
      expect(ray.originX).toBeCloseTo(0.5);

      expect(ray.length).toBeCloseTo(1.05);

      expect(ray.opacity).toBeCloseTo(0.0725);

      expect(ray.angle).toBeGreaterThanOrEqual(-0.38);
      expect(ray.angle).toBeLessThanOrEqual(0.38);

      expect(ray.width).toBeGreaterThanOrEqual(0.035);
      expect(ray.width).toBeLessThanOrEqual(0.13);

      expect(ray.phase).toBeGreaterThanOrEqual(0);
      expect(ray.phase).toBeLessThanOrEqual(Math.PI * 2);

      expect(ray.frequency).toBeGreaterThanOrEqual(0.3);
      expect(ray.frequency).toBeLessThanOrEqual(0.8);

      expect(ray.movement).toBeGreaterThanOrEqual(0.008);
      expect(ray.movement).toBeLessThanOrEqual(0.025);
    }
  });

  it("replaces existing rays when called again", () => {
    const renderer = new SunRayRenderer({
      rayCount: 3,
    });

    const oldRays = renderer.rays;

    renderer.createRays();

    expect(renderer.rays).toHaveLength(3);
    expect(renderer.rays).not.toBe(oldRays);
  });

  it("generates new random values for each ray", () => {
    const random = vi.fn(() => 0.5);

    new SunRayRenderer({
      rayCount: 2,
      random,
    });

    expect(random).toHaveBeenCalledTimes(16);
  });
});

describe("SunRayRenderer.resize", () => {
  let renderer;

  beforeEach(() => {
    renderer = new SunRayRenderer();
  });

  it("updates canvas dimensions", () => {
    renderer.resize(800, 600);

    expect(renderer.width).toBe(800);
    expect(renderer.height).toBe(600);
  });

  it.each([
    [0, 100],
    [100, 0],
    [-1, 100],
    [100, -1],
    [NaN, 100],
    [100, NaN],
    [Infinity, 100],
    [100, Infinity],
  ])("rejects invalid dimensions (%s, %s)", (width, height) => {
    expect(() => renderer.resize(width, height)).toThrow(
      RangeError,
    );
  });

  it("preserves previous dimensions after invalid resize", () => {
    renderer.resize(800, 600);

    expect(() => renderer.resize(0, 400)).toThrow(
      RangeError,
    );

    expect(renderer.width).toBe(800);
    expect(renderer.height).toBe(600);
  });
});

describe("SunRayRenderer.update", () => {
  let renderer;

  beforeEach(() => {
    renderer = new SunRayRenderer({
      speed: 2,
    });
  });

  it("advances animation time using delta time and speed", () => {
    renderer.update(0.5);

    expect(renderer.time).toBe(1);
  });

  it("uses zero as the default delta time", () => {
    renderer.update();

    expect(renderer.time).toBe(0);
  });

  it("does not change time for zero delta time", () => {
    renderer.update(0);

    expect(renderer.time).toBe(0);
  });

  it("accumulates time across multiple updates", () => {
    renderer.update(0.2);
    renderer.update(0.3);

    expect(renderer.time).toBeCloseTo(1);
  });

  it.each([-0.1, NaN, Infinity, -Infinity])(
    "rejects invalid delta time: %s",
    (deltaTime) => {
      expect(() => renderer.update(deltaTime)).toThrow(
        RangeError,
      );
    },
  );

  it("preserves time after an invalid update", () => {
    renderer.update(0.5);

    expect(() => renderer.update(-1)).toThrow(RangeError);
    expect(renderer.time).toBe(1);
  });
});

describe("SunRayRenderer.drawAtmosphere", () => {
  let renderer;
  let context;

  beforeEach(() => {
    renderer = new SunRayRenderer();
    renderer.resize(800, 600);
    context = createContext();
  });

  it("creates a radial gradient", () => {
    renderer.drawAtmosphere(context);

    expect(context.createRadialGradient).toHaveBeenCalledWith(
      400,
      30,
      0,
      400,
      30,
      680,
    );
  });

  it("adds three atmosphere color stops", () => {
    renderer.drawAtmosphere(context);

    expect(context.gradient.addColorStop).toHaveBeenCalledTimes(3);

    expect(context.gradient.addColorStop).toHaveBeenNthCalledWith(
      1,
      0,
      "rgba(255, 214, 130, 0.12)",
    );

    expect(context.gradient.addColorStop).toHaveBeenNthCalledWith(
      2,
      0.4,
      "rgba(255, 196, 100, 0.045)",
    );

    expect(context.gradient.addColorStop).toHaveBeenNthCalledWith(
      3,
      1,
      "rgba(255, 180, 80, 0)",
    );
  });

  it("draws the atmosphere over the canvas", () => {
    renderer.drawAtmosphere(context);

    expect(context.fillRect).toHaveBeenCalledWith(
      0,
      0,
      800,
      600,
    );
  });

  it("uses screen composite blending", () => {
    renderer.drawAtmosphere(context);

    expect(context.globalCompositeOperation).toBe("screen");
  });

  it("saves and restores canvas state", () => {
    renderer.drawAtmosphere(context);

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("does not draw without valid dimensions", () => {
    const emptyRenderer = new SunRayRenderer();

    emptyRenderer.drawAtmosphere(context);

    expect(context.createRadialGradient).not.toHaveBeenCalled();
    expect(context.fillRect).not.toHaveBeenCalled();
  });

  it("restores context if atmosphere drawing throws", () => {
    context.fillRect.mockImplementation(() => {
      throw new Error("Drawing failed");
    });

    expect(() => renderer.drawAtmosphere(context)).toThrow(
      "Drawing failed",
    );

    expect(context.restore).toHaveBeenCalledOnce();
  });
});

describe("SunRayRenderer.drawRay", () => {
  let renderer;
  let context;

  beforeEach(() => {
    renderer = new SunRayRenderer({
      random: () => 0.5,
      intensity: 0.8,
    });

    renderer.resize(800, 600);
    context = createContext();
  });

  it("creates a linear gradient for the ray", () => {
    const ray = renderer.rays[0];

    renderer.drawRay(context, ray);

    expect(context.createLinearGradient).toHaveBeenCalledOnce();
  });

  it("adds three gradient color stops", () => {
    renderer.drawRay(context, renderer.rays[0]);

    expect(context.gradient.addColorStop).toHaveBeenCalledTimes(3);

    expect(context.gradient.addColorStop).toHaveBeenNthCalledWith(
      3,
      1,
      "rgba(255, 190, 100, 0)",
    );
  });

  it("translates to the ray origin", () => {
    const ray = renderer.rays[0];

    renderer.drawRay(context, ray);

    const movement =
      Math.sin(renderer.time * ray.frequency + ray.phase) *
      ray.movement;

    const originX = (ray.originX + movement) * renderer.width;
    const originY = -renderer.height * 0.08;

    expect(context.translate).toHaveBeenCalledWith(
      originX,
      originY,
    );
  });

  it("rotates the ray by its configured angle", () => {
    const ray = renderer.rays[0];

    renderer.drawRay(context, ray);

    expect(context.rotate).toHaveBeenCalledWith(ray.angle);
  });

  it("draws the ray beam geometry", () => {
    renderer.drawRay(context, renderer.rays[0]);

    expect(context.beginPath).toHaveBeenCalledOnce();
    expect(context.moveTo).toHaveBeenCalledOnce();
    expect(context.lineTo).toHaveBeenCalledTimes(3);
    expect(context.closePath).toHaveBeenCalledOnce();
    expect(context.fill).toHaveBeenCalledOnce();
  });

  it("uses screen composite blending", () => {
    renderer.drawRay(context, renderer.rays[0]);

    expect(context.globalCompositeOperation).toBe("screen");
    expect(context.globalAlpha).toBe(1);
  });

  it("saves and restores context state", () => {
    renderer.drawRay(context, renderer.rays[0]);

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("restores context when ray drawing throws", () => {
    context.fill.mockImplementation(() => {
      throw new Error("Ray drawing failed");
    });

    expect(() =>
      renderer.drawRay(context, renderer.rays[0]),
    ).toThrow("Ray drawing failed");

    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("changes ray origin as animation time changes", () => {
    const ray = {
      originX: 0.5,
      angle: 0,
      width: 0.1,
      length: 1,
      opacity: 0.1,
      phase: 0,
      frequency: 1,
      movement: 0.02,
    };

    renderer.time = 0;
    renderer.drawRay(context, ray);

    const firstOrigin = context.translate.mock.calls[0][0];

    context.translate.mockClear();

    renderer.time = Math.PI / 2;
    renderer.drawRay(context, ray);

    const secondOrigin = context.translate.mock.calls[0][0];

    expect(secondOrigin).not.toBe(firstOrigin);
  });
});

describe("SunRayRenderer.render", () => {
  let renderer;
  let context;

  beforeEach(() => {
    renderer = new SunRayRenderer({
      rayCount: 4,
    });

    context = createContext();
  });

  it("rejects an invalid context", () => {
    expect(() => renderer.render(null)).toThrow(TypeError);
    expect(() => renderer.render({})).toThrow(TypeError);
  });

  it("does not render before dimensions are initialized", () => {
    renderer.render(context);

    expect(context.createRadialGradient).not.toHaveBeenCalled();
    expect(context.createLinearGradient).not.toHaveBeenCalled();
  });

  it("renders atmosphere and every ray", () => {
    renderer.resize(800, 600);

    renderer.render(context);

    expect(context.createRadialGradient).toHaveBeenCalledOnce();
    expect(context.createLinearGradient).toHaveBeenCalledTimes(4);

    expect(context.fillRect).toHaveBeenCalledOnce();
    expect(context.fill).toHaveBeenCalledTimes(4);
  });

  it("renders no rays when ray list is empty", () => {
    renderer.resize(800, 600);
    renderer.rays = [];

    renderer.render(context);

    expect(context.createRadialGradient).toHaveBeenCalledOnce();
    expect(context.createLinearGradient).not.toHaveBeenCalled();
  });
});

describe("SunRayRenderer.setIntensity", () => {
  let renderer;

  beforeEach(() => {
    renderer = new SunRayRenderer();
  });

  it("updates intensity", () => {
    renderer.setIntensity(0.9);

    expect(renderer.intensity).toBe(0.9);
  });

  it("accepts zero", () => {
    renderer.setIntensity(0);

    expect(renderer.intensity).toBe(0);
  });

  it("accepts one", () => {
    renderer.setIntensity(1);

    expect(renderer.intensity).toBe(1);
  });

  it.each([-0.1, 1.1, NaN, Infinity, -Infinity])(
    "rejects invalid intensity: %s",
    (intensity) => {
      expect(() => renderer.setIntensity(intensity)).toThrow(
        RangeError,
      );
    },
  );

  it("preserves intensity after invalid input", () => {
    const previous = renderer.intensity;

    expect(() => renderer.setIntensity(2)).toThrow(RangeError);

    expect(renderer.intensity).toBe(previous);
  });
});

describe("SunRayRenderer.setSpeed", () => {
  let renderer;

  beforeEach(() => {
    renderer = new SunRayRenderer();
  });

  it("updates speed", () => {
    renderer.setSpeed(2.5);

    expect(renderer.speed).toBe(2.5);
  });

  it.each([0, -1, NaN, Infinity, -Infinity])(
    "rejects invalid speed: %s",
    (speed) => {
      expect(() => renderer.setSpeed(speed)).toThrow(
        RangeError,
      );
    },
  );

  it("preserves speed after invalid input", () => {
    const previous = renderer.speed;

    expect(() => renderer.setSpeed(0)).toThrow(RangeError);

    expect(renderer.speed).toBe(previous);
  });
});

describe("SunRayRenderer.setColor", () => {
  let renderer;

  beforeEach(() => {
    renderer = new SunRayRenderer();
  });

  it("updates the color", () => {
    renderer.setColor("#FFAA33");

    expect(renderer.color).toBe("#FFAA33");
  });

  it.each(["", "   ", null, 123])(
    "rejects invalid color: %s",
    (color) => {
      expect(() => renderer.setColor(color)).toThrow(
        TypeError,
      );
    },
  );

  it("preserves the previous color after invalid input", () => {
    const previous = renderer.color;

    expect(() => renderer.setColor("")).toThrow(TypeError);

    expect(renderer.color).toBe(previous);
  });
});

describe("SunRayRenderer.destroy", () => {
  it("clears rays and resets dimensions and time", () => {
    const renderer = new SunRayRenderer({
      rayCount: 5,
    });

    renderer.resize(800, 600);
    renderer.update(2);

    renderer.destroy();

    expect(renderer.rays).toEqual([]);
    expect(renderer.width).toBe(0);
    expect(renderer.height).toBe(0);
    expect(renderer.time).toBe(0);
  });

  it("can be called repeatedly", () => {
    const renderer = new SunRayRenderer();

    expect(() => {
      renderer.destroy();
      renderer.destroy();
    }).not.toThrow();

    expect(renderer.rays).toEqual([]);
  });
});
