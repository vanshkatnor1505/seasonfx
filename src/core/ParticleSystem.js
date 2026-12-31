
import { ParticleEngine } from "./ParticleEngine.js";
import { AnimationLoop } from "./AnimationLoop.js";
import { CanvasRenderer } from "./CanvasRenderer.js";

export class ParticleSystem {
  constructor({
    canvas,
    drawParticle,
    onUpdate,
    maxParticles = 500,
    pixelRatio,
    maxDeltaTime = 0.05,
  } = {}) {
    if (typeof drawParticle !== "function") {
      throw new TypeError("drawParticle must be a function");
    }

    if (onUpdate !== undefined && typeof onUpdate !== "function") {
      throw new TypeError("onUpdate must be a function");
    }

    if (!canvas) {
      throw new TypeError("A canvas element is required");
    }

    this.onUpdate = onUpdate;

    this.engine = new ParticleEngine({ maxParticles });

    this.renderer = new CanvasRenderer(canvas, {
      pixelRatio,
    });

    this.drawParticle = drawParticle;
    this.canvas = canvas;

    this.loop = new AnimationLoop({
      maxDeltaTime,
      onFrame: (deltaTime) => {
        this.update(deltaTime);
        this.render();
      },
    });
  }

  get particles() {
    return this.engine.particles;
  }

  set particles(value) {
    if (!Array.isArray(value)) {
      throw new TypeError("particles must be an array");
    }

    if (value.length > this.engine.maxParticles) {
      throw new RangeError(
        "particles cannot exceed maxParticles",
      );
    }

    this.engine.particles = value;
  }

  update(deltaTime) {
    this.engine.update(deltaTime);
    this.onUpdate?.(deltaTime, this);
  }

  render() {
    this.renderer.render(
      this.engine.particles,
      this.drawParticle,
    );
  }

  resize(width, height) {
    this.renderer.resize(width, height);
    this.render();
  }

  addParticle(particle) {
    return this.engine.addParticle(particle);
  }

  spawn(factory, count = 1) {
    return this.engine.spawn(factory, count);
  }

  clear() {
    this.engine.clear();
    this.renderer.clear();
  }

  start() {
    this.loop.start();
  }

  pause() {
    this.loop.pause();
  }

  resume() {
    this.loop.resume();
  }

  stop() {
    this.loop.stop();
  }

  destroy() {
    this.stop();
    this.clear();
  }

  get particleCount() {
    return this.engine.count;
  }

  get isRunning() {
    return this.loop.isRunning;
  }

  get isPaused() {
    return this.loop.isPaused;
  }
}
