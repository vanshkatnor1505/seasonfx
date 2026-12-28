
import { ParticleSystem } from "../core/ParticleSystem.js";
import { createSnowflake, drawSnowflake } from "./winter.js";

export class WinterEffect {
  constructor({
    canvas,
    intensity = 50,
    speed = 1,
    wind = 0,
    maxParticles = 200,
    pixelRatio,
    random = Math.random,
    color = "#FFFFFF"
  } = {}) {
    if (!canvas) {
      throw new TypeError("A canvas element is required");
    }

    if (!Number.isFinite(intensity) || intensity < 1 || intensity > 100) {
      throw new RangeError("intensity must be between 1 and 100");
    }

    if (!Number.isFinite(speed) || speed <= 0) {
      throw new RangeError("speed must be positive");
    }

    if (!Number.isFinite(wind)) {
      throw new RangeError("wind must be a finite number");
    }

    if (typeof random !== "function") {
      throw new TypeError("random must be a function");
    }

    if (typeof color !== "string" || !color.trim()) {
      throw new TypeError("color must be a non-empty string");
    }

    this.canvas = canvas;
    this.intensity = intensity;
    this.speed = speed;
    this.wind = wind;
    this.maxParticles = maxParticles;
    this.random = random;
    this.color = color;

    this.width = 0;
    this.height = 0;
    this.isDestroyed = false;

    this.system = new ParticleSystem({
      canvas,
      drawParticle: drawSnowflake,
      maxParticles,
      pixelRatio,
      onUpdate: () => this.updateParticles()
    });

    const bounds = this.getCanvasSize();
    this.resize(bounds.width, bounds.height);

    this.populate();
  }

  getCanvasSize() {
    const bounds = this.canvas.getBoundingClientRect?.();

    return {
      width: bounds?.width || this.canvas.clientWidth || this.canvas.width,
      height: bounds?.height || this.canvas.clientHeight || this.canvas.height
    };
  }

  createParticle() {
    const particle = createSnowflake({
      width: this.width,
      height: this.height,
      random: this.random
    });

    particle.baseVx = particle.vx;
    particle.baseVy = particle.vy;
    particle.color = this.color;

    this.applyParticleMotion(particle);

    return particle;
  }

  applyParticleMotion(particle) {
    particle.vx = particle.baseVx * this.speed + this.wind;
    particle.vy = particle.baseVy * this.speed;
  }

  populate() {
    const count = Math.min(
      this.maxParticles,
      Math.round(this.maxParticles * this.intensity / 100)
    );

    this.system.spawn(() => this.createParticle(), count);
  }

  setIntensity(intensity) {
    if (!Number.isFinite(intensity) || intensity < 1 || intensity > 100) {
      throw new RangeError("intensity must be between 1 and 100");
    }

    this.intensity = intensity;

    const targetCount = Math.min(
      this.maxParticles,
      Math.round(this.maxParticles * intensity / 100)
    );

    const currentCount = this.particleCount;

    if (targetCount > currentCount) {
      this.system.spawn(
        () => this.createParticle(),
        targetCount - currentCount
      );
    } else if (targetCount < currentCount) {
      this.system.engine.particles.length = targetCount;
    }

    this.system.render();
  }

  setSpeed(speed) {
    if (!Number.isFinite(speed) || speed <= 0) {
      throw new RangeError("speed must be positive");
    }

    this.speed = speed;

    for (const particle of this.system.engine.particles) {
      this.applyParticleMotion(particle);
    }
  }

  setWind(wind) {
    if (!Number.isFinite(wind)) {
      throw new RangeError("wind must be a finite number");
    }

    this.wind = wind;

    for (const particle of this.system.engine.particles) {
      this.applyParticleMotion(particle);
    }
  }

  setColor(color) {
    if (typeof color !== "string" || !color.trim()) {
      throw new TypeError("color must be a non-empty string");
    }

    this.color = color;

    for (const particle of this.system.engine.particles) {
      particle.color = color;
    }

    this.system.render();
  }

  updateParticles() {
    for (const particle of this.system.engine.particles) {
      if (particle.x < -particle.size) {
        particle.x = this.width + particle.size;
      } else if (particle.x > this.width + particle.size) {
        particle.x = -particle.size;
      }

      if (particle.y > this.height + particle.size) {
        const replacement = this.createParticle();
        replacement.y = -replacement.size;
        particle.reset(replacement);
      }
    }
  }

  resize(width, height) {
    if (this.isDestroyed) {
      throw new Error("WinterEffect has been destroyed");
    }

    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError("Canvas dimensions must be positive");
    }

    this.width = width;
    this.height = height;

    this.system.resize(width, height);
  }

  start() {
    if (this.isDestroyed) {
      throw new Error("WinterEffect has been destroyed");
    }

    this.system.start();
  }

  pause() {
    if (!this.isDestroyed) {
      this.system.pause();
    }
  }

  resume() {
    if (this.isDestroyed) {
      throw new Error("WinterEffect has been destroyed");
    }

    this.system.resume();
  }

  stop() {
    if (!this.isDestroyed) {
      this.system.stop();
    }
  }

  destroy() {
    if (this.isDestroyed) return;

    this.system.destroy();
    this.isDestroyed = true;
  }

  get particleCount() {
    return this.system.particleCount;
  }

  get isRunning() {
    return this.system.isRunning;
  }

  get isPaused() {
    return this.system.isPaused;
  }
}
