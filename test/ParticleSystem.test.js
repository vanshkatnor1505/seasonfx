
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ParticleSystem } from "../src/core/ParticleSystem.js";
import { Particle } from "../src/core/Particle.js";

describe("ParticleSystem", () => {
  let canvas;
  let context;
  let system;
  let drawParticle;

  beforeEach(() => {
    context = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
    };

    canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
    };

    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    drawParticle = vi.fn();

    system = new ParticleSystem({
      canvas,
      drawParticle,
      pixelRatio: 1,
    });
  });

  afterEach(() => {
    system?.destroy();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // Constructor
  describe("constructor", () => {
    it("should create a ParticleSystem instance", () => {
      expect(system).toBeInstanceOf(ParticleSystem);
    });

    it("should store the canvas", () => {
      expect(system.canvas).toBe(canvas);
    });

    it("should store the drawing callback", () => {
      expect(system.drawParticle).toBe(drawParticle);
    });

    it("should initialize the particle engine", () => {
      expect(system.engine).toBeDefined();
      expect(system.particles).toEqual([]);
      expect(system.particleCount).toBe(0);
    });

    it("should initialize the canvas renderer", () => {
      expect(system.renderer).toBeDefined();
      expect(system.renderer.canvas).toBe(canvas);
      expect(system.renderer.context).toBe(context);
    });

    it("should initialize the animation loop", () => {
      expect(system.loop).toBeDefined();
      expect(system.isRunning).toBe(false);
      expect(system.isPaused).toBe(false);
    });

    it("should store the onUpdate callback", () => {
      const onUpdate = vi.fn();

      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        onUpdate,
      });

      expect(customSystem.onUpdate).toBe(onUpdate);
      customSystem.destroy();
    });

    it("should accept custom maxParticles", () => {
      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        maxParticles: 25,
      });

      expect(customSystem.engine.maxParticles).toBe(25);
      customSystem.destroy();
    });

    it("should reject a missing drawParticle callback", () => {
      expect(
        () => new ParticleSystem({ canvas })
      ).toThrow(TypeError);
    });

    it("should reject a non-function drawParticle callback", () => {
      expect(
        () => new ParticleSystem({
          canvas,
          drawParticle: "invalid",
        })
      ).toThrow(TypeError);
    });

    it("should reject a non-function onUpdate callback", () => {
      expect(
        () => new ParticleSystem({
          canvas,
          drawParticle,
          onUpdate: "invalid",
        })
      ).toThrow(TypeError);
    });

    it("should accept an omitted onUpdate callback", () => {
      expect(
        () => new ParticleSystem({ canvas, drawParticle })
      ).not.toThrow();
    });

    it("should reject a missing canvas", () => {
      expect(
        () => new ParticleSystem({ drawParticle })
      ).toThrow(TypeError);
    });

    it("should reject an invalid canvas", () => {
      expect(
        () => new ParticleSystem({
          canvas: {},
          drawParticle,
        })
      ).toThrow(TypeError);
    });

    it("should forward pixelRatio to CanvasRenderer", () => {
      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        pixelRatio: 2,
      });

      expect(customSystem.renderer.pixelRatio).toBe(2);
      customSystem.destroy();
    });

    it("should forward maxParticles to ParticleEngine", () => {
      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        maxParticles: 75,
      });

      expect(customSystem.engine.maxParticles).toBe(75);
      customSystem.destroy();
    });

    it("should forward maxDeltaTime to AnimationLoop", () => {
      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        maxDeltaTime: 0.1,
      });

      expect(customSystem.loop.maxDeltaTime).toBe(0.1);
      customSystem.destroy();
    });
  });

  // Particles getter and setter
  describe("particles", () => {
    it("should return the engine particle array", () => {
      const particle = new Particle();

      system.addParticle(particle);

      expect(system.particles).toBe(system.engine.particles);
      expect(system.particles[0]).toBe(particle);
    });

    it("should allow replacing the particle array", () => {
      const particles = [
        new Particle({ x: 10 }),
        new Particle({ x: 20 }),
      ];

      system.particles = particles;

      expect(system.particles).toBe(particles);
      expect(system.particleCount).toBe(2);
    });

    it("should allow assigning an empty array", () => {
      system.addParticle(new Particle());

      system.particles = [];

      expect(system.particles).toEqual([]);
      expect(system.particleCount).toBe(0);
    });

    it("should reject non-array values", () => {
      expect(() => {
        system.particles = null;
      }).toThrow(TypeError);

      expect(() => {
        system.particles = {};
      }).toThrow(TypeError);
    });

    it("should reject arrays exceeding maxParticles", () => {
      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        maxParticles: 2,
      });

      expect(() => {
        customSystem.particles = [
          new Particle(),
          new Particle(),
          new Particle(),
        ];
      }).toThrow(RangeError);

      expect(customSystem.particleCount).toBe(0);
      customSystem.destroy();
    });

    it("should accept an array at the capacity limit", () => {
      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        maxParticles: 2,
      });

      const particles = [new Particle(), new Particle()];

      customSystem.particles = particles;

      expect(customSystem.particleCount).toBe(2);
      customSystem.destroy();
    });

    it("should not replace the existing array after an invalid assignment", () => {
      const original = [new Particle()];

      system.particles = original;

      expect(() => {
        system.particles = "invalid";
      }).toThrow(TypeError);

      expect(system.particles).toBe(original);
    });
  });

  // update
  describe("update", () => {
    it("should update all particles", () => {
      const first = new Particle({ x: 0, vx: 10 });
      const second = new Particle({ x: 20, vx: 5 });

      system.addParticle(first);
      system.addParticle(second);

      system.update(1);

      expect(first.x).toBe(10);
      expect(second.x).toBe(25);
    });

    it("should invoke onUpdate after updating particles", () => {
      const particle = new Particle({ x: 0, vx: 10 });
      const onUpdate = vi.fn();

      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        onUpdate,
      });

      customSystem.addParticle(particle);
      customSystem.update(1);

      expect(onUpdate).toHaveBeenCalledWith(1, customSystem);
      expect(particle.x).toBe(10);

      customSystem.destroy();
    });

    it("should invoke onUpdate with the system instance", () => {
      const onUpdate = vi.fn();

      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        onUpdate,
      });

      customSystem.update(0.5);

      expect(onUpdate).toHaveBeenCalledWith(0.5, customSystem);
      customSystem.destroy();
    });

    it("should work without an onUpdate callback", () => {
      expect(() => system.update(1)).not.toThrow();
    });

    it("should remove expired particles during update", () => {
      const alive = new Particle({ life: 10 });
      const dead = new Particle({ life: 0.5 });

      system.addParticle(alive);
      system.addParticle(dead);

      system.update(1);

      expect(system.particles).toEqual([alive]);
      expect(system.particleCount).toBe(1);
    });

    it("should reject invalid deltaTime", () => {
      expect(() => system.update(-1)).toThrow(RangeError);
      expect(() => system.update(NaN)).toThrow(RangeError);
      expect(() => system.update(Infinity)).toThrow(RangeError);
    });

    it("should not invoke onUpdate when engine update throws", () => {
      const onUpdate = vi.fn();

      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        onUpdate,
      });

      expect(() => customSystem.update(-1)).toThrow(RangeError);
      expect(onUpdate).not.toHaveBeenCalled();

      customSystem.destroy();
    });
  });

  // render
  describe("render", () => {
    it("should render particles using the drawing callback", () => {
      const particle = new Particle({ x: 10, y: 20 });

      system.addParticle(particle);
      system.render();

      expect(drawParticle).toHaveBeenCalledWith(context, particle);
    });

    it("should clear the canvas before drawing", () => {
      system.resize(400, 300);
      system.render();

      expect(context.clearRect).toHaveBeenCalledWith(0, 0, 400, 300);
    });

    it("should render every particle", () => {
      system.spawn(() => new Particle(), 3);
      system.render();

      expect(drawParticle).toHaveBeenCalledTimes(3);
    });

    it("should render an empty particle array", () => {
      expect(() => system.render()).not.toThrow();
      expect(drawParticle).not.toHaveBeenCalled();
    });
  });

  // resize
  describe("resize", () => {
    it("should resize the canvas", () => {
      system.resize(400, 300);

      expect(system.renderer.width).toBe(400);
      expect(system.renderer.height).toBe(300);
      expect(canvas.width).toBe(400);
      expect(canvas.height).toBe(300);
    });

    it("should render after resizing", () => {
      const renderSpy = vi.spyOn(system, "render");

      system.resize(400, 300);

      expect(renderSpy).toHaveBeenCalledTimes(1);
    });

    it("should preserve particles after resizing", () => {
      const particle = new Particle();

      system.addParticle(particle);
      system.resize(400, 300);

      expect(system.particles).toContain(particle);
    });

    it("should reject invalid dimensions", () => {
      expect(() => system.resize(-1, 100)).toThrow(RangeError);
      expect(() => system.resize(100, -1)).toThrow(RangeError);
      expect(() => system.resize(NaN, 100)).toThrow(RangeError);
    });
  });

  // addParticle
  describe("addParticle", () => {
    it("should add a particle", () => {
      const particle = new Particle();

      expect(system.addParticle(particle)).toBe(true);
      expect(system.particles).toContain(particle);
      expect(system.particleCount).toBe(1);
    });

    it("should reject non-Particle values", () => {
      expect(() => system.addParticle({})).toThrow(TypeError);
    });

    it("should return false when capacity is reached", () => {
      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        maxParticles: 1,
      });

      customSystem.addParticle(new Particle());

      expect(customSystem.addParticle(new Particle())).toBe(false);
      expect(customSystem.particleCount).toBe(1);

      customSystem.destroy();
    });
  });

  // spawn
  describe("spawn", () => {
    it("should spawn particles using a factory", () => {
      const result = system.spawn(
        (index) => new Particle({ x: index }),
        3
      );

      expect(result).toBe(3);
      expect(system.particleCount).toBe(3);
      expect(system.particles.map((particle) => particle.x)).toEqual([
        0, 1, 2,
      ]);
    });

    it("should return the number of particles spawned", () => {
      expect(system.spawn(() => new Particle(), 5)).toBe(5);
    });

    it("should respect the maximum particle capacity", () => {
      const customSystem = new ParticleSystem({
        canvas,
        drawParticle,
        maxParticles: 2,
      });

      expect(customSystem.spawn(() => new Particle(), 5)).toBe(2);
      expect(customSystem.particleCount).toBe(2);

      customSystem.destroy();
    });

    it("should forward invalid factory errors", () => {
      expect(() => system.spawn(null, 1)).toThrow(TypeError);
    });
  });

  // clear
  describe("clear", () => {
    it("should remove all particles", () => {
      system.spawn(() => new Particle(), 5);

      system.clear();

      expect(system.particles).toEqual([]);
      expect(system.particleCount).toBe(0);
    });

    it("should clear the canvas", () => {
      system.resize(400, 300);
      system.clear();

      expect(context.clearRect).toHaveBeenLastCalledWith(0, 0, 400, 300);
    });

    it("should clear particles and canvas together", () => {
      system.addParticle(new Particle());
      system.resize(200, 100);

      system.clear();

      expect(system.particleCount).toBe(0);
      expect(context.clearRect).toHaveBeenLastCalledWith(0, 0, 200, 100);
    });

    it("should allow clearing an already empty system", () => {
      expect(() => system.clear()).not.toThrow();
      expect(system.particleCount).toBe(0);
    });
  });

  // start, pause, resume, stop
  describe("lifecycle", () => {
    it("should start the animation loop", () => {
      system.start();

      expect(system.isRunning).toBe(true);
      expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    });

    it("should not start multiple animation loops", () => {
      system.start();
      system.start();

      expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    });

    it("should pause the animation loop", () => {
      system.start();
      system.pause();

      expect(system.isRunning).toBe(true);
      expect(system.isPaused).toBe(true);
      expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
    });

    it("should resume a paused animation loop", () => {
      system.start();
      system.pause();
      system.resume();

      expect(system.isRunning).toBe(true);
      expect(system.isPaused).toBe(false);
      expect(requestAnimationFrame).toHaveBeenCalledTimes(2);
    });

    it("should stop the animation loop", () => {
      system.start();
      system.stop();

      expect(system.isRunning).toBe(false);
      expect(system.isPaused).toBe(false);
    });

    it("should allow restarting after stopping", () => {
      system.start();
      system.stop();
      system.start();

      expect(system.isRunning).toBe(true);
      expect(requestAnimationFrame).toHaveBeenCalledTimes(2);
    });

    it("should safely handle pause before start", () => {
      expect(() => system.pause()).not.toThrow();
      expect(system.isPaused).toBe(false);
    });

    it("should safely handle resume before start", () => {
      expect(() => system.resume()).not.toThrow();
      expect(system.isRunning).toBe(false);
    });

    it("should safely handle repeated stop calls", () => {
      system.start();
      system.stop();

      expect(() => system.stop()).not.toThrow();
      expect(system.isRunning).toBe(false);
    });
  });

  // Animation integration
  describe("animation integration", () => {
    it("should update and render on animation frames", () => {
      system.start();

      const frameCallback = requestAnimationFrame.mock.calls[0][0];
      const updateSpy = vi.spyOn(system, "update");
      const renderSpy = vi.spyOn(system, "render");

      frameCallback(1000);

      expect(updateSpy).toHaveBeenCalledWith(0);
      expect(renderSpy).toHaveBeenCalledTimes(1);
    });

    it("should pass calculated deltaTime into updates", () => {
      system.start();

      const firstFrame = requestAnimationFrame.mock.calls[0][0];
      firstFrame(1000);

      const secondFrame = requestAnimationFrame.mock.calls[1][0];
      secondFrame(1020);

      expect(system.loop.lastTimestamp).toBe(1020);
    });

    it("should update particles during animation frames", () => {
      const particle = new Particle({
        x: 0,
        vx: 10,
      });

      system.addParticle(particle);
      system.start();

      const firstFrame = requestAnimationFrame.mock.calls[0][0];
      firstFrame(1000);

      const secondFrame = requestAnimationFrame.mock.calls[1][0];
      secondFrame(1100);

      expect(particle.x).toBeCloseTo(0.5);
    });

    it("should not render another frame after stopping", () => {
      system.start();

      const frameCallback = requestAnimationFrame.mock.calls[0][0];
      system.stop();

      const renderSpy = vi.spyOn(system, "render");
      frameCallback(1000);

      expect(renderSpy).not.toHaveBeenCalled();
    });
  });

  // destroy
  describe("destroy", () => {
    it("should stop the animation loop", () => {
      system.start();
      system.destroy();

      expect(system.isRunning).toBe(false);
    });

    it("should clear all particles", () => {
      system.spawn(() => new Particle(), 5);

      system.destroy();

      expect(system.particleCount).toBe(0);
    });

    it("should clear the canvas", () => {
      system.resize(400, 300);
      system.destroy();

      expect(context.clearRect).toHaveBeenLastCalledWith(0, 0, 400, 300);
    });

    it("should stop and clear together", () => {
      system.addParticle(new Particle());
      system.start();

      system.destroy();

      expect(system.isRunning).toBe(false);
      expect(system.particleCount).toBe(0);
    });

    it("should safely handle repeated destroy calls", () => {
      system.addParticle(new Particle());

      expect(() => {
        system.destroy();
        system.destroy();
      }).not.toThrow();

      expect(system.particleCount).toBe(0);
    });
  });

  // Getters
  describe("getters", () => {
    it("should return the current particle count", () => {
      system.spawn(() => new Particle(), 4);

      expect(system.particleCount).toBe(4);
    });

    it("should reflect particle removal", () => {
      system.addParticle(new Particle({ life: 0 }));

      system.update(0);

      expect(system.particleCount).toBe(0);
    });

    it("should reflect running state", () => {
      system.start();

      expect(system.isRunning).toBe(true);
    });

    it("should reflect paused state", () => {
      system.start();
      system.pause();

      expect(system.isPaused).toBe(true);
    });
  });
});
