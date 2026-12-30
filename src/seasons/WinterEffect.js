
import { ParticleSystem } from "../core/ParticleSystem.js";

import {
  createSnowflake,
  drawSnowflake,
  WINTER_PARTICLE_TYPES,
} from "./winter.js";

import { snowRegistry } from "./SnowRegistry.js";

function validateParticleTypes(particleTypes) {
  if (
    !Array.isArray(particleTypes) ||
    particleTypes.length === 0 ||
    particleTypes.some((type) => !WINTER_PARTICLE_TYPES.includes(type))
  ) {
    throw new TypeError(
      "particleTypes must contain valid winter particle types",
    );
  }
}

function validateColors(colors) {
  if (
    !Array.isArray(colors) ||
    colors.length === 0 ||
    colors.some(
      (color) => typeof color !== "string" || !color.trim(),
    )
  ) {
    throw new TypeError(
      "colors must be a non-empty array of valid color strings",
    );
  }
}

export class WinterEffect {
  constructor({
    canvas,
    intensity = 50,
    speed = 1,
    wind = 0,
    maxParticles = 200,
    pixelRatio,
    random = Math.random,
    color = "#FFFFFF",
    colors,
    particleTypes = WINTER_PARTICLE_TYPES,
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

    validateParticleTypes(particleTypes);

    if (colors !== undefined) {
      validateColors(colors);
    }

    this.canvas = canvas;
    this.intensity = intensity;
    this.speed = speed;
    this.wind = wind;
    this.maxParticles = maxParticles;
    this.random = random;

    this.color = color;
    this.colors = colors ? [...colors] : [color];
    this.hasCustomColors = colors !== undefined;

    this.particleTypes = [...particleTypes];

    this.width = 0;
    this.height = 0;
    this.isDestroyed = false;

    this.system = new ParticleSystem({
      canvas,
      drawParticle: drawSnowflake,
      maxParticles,
      pixelRatio,
      onUpdate: (deltaTime) => this.updateParticles(deltaTime),
    });

    const bounds = this.getCanvasSize();

    this.resize(bounds.width, bounds.height);
    this.populate();
  }

  getCanvasSize() {
    const bounds = this.canvas.getBoundingClientRect?.();

    return {
      width:
        bounds?.width ||
        this.canvas.clientWidth ||
        this.canvas.width,
      height:
        bounds?.height ||
        this.canvas.clientHeight ||
        this.canvas.height,
    };
  }

  getRandomColor() {
    return this.colors[
      Math.floor(this.random() * this.colors.length)
    ];
  }

  createParticle() {
    const particle = createSnowflake({
      width: this.width,
      height: this.height,
      random: this.random,
      particleTypes: this.particleTypes,
    });

    particle.color = this.getRandomColor();

    return particle;
  }

  applyParticleMotion(particle) {
    particle.vx = particle.baseVx * this.speed + this.wind;
    particle.vy = particle.baseVy * this.speed;
  }

  populate() {
    const count = Math.min(
      this.maxParticles,
      Math.round((this.maxParticles * this.intensity) / 100),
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
      Math.round((this.maxParticles * intensity) / 100),
    );

    const currentCount = this.particleCount;

    if (targetCount > currentCount) {
      this.system.spawn(
        () => this.createParticle(),
        targetCount - currentCount,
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
      throw new TypeError("wind must be a finite number");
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

    if (this.hasCustomColors) {
      return;
    }

    this.colors = [color];

    for (const particle of this.system.engine.particles) {
      particle.color = color;
    }

    this.system.render();
  }

  setColors(colors) {
    validateColors(colors);

    this.colors = [...colors];
    this.hasCustomColors = true;

    for (const particle of this.system.engine.particles) {
      particle.color = this.getRandomColor();
    }

    this.system.render();
  }

  clearColors() {
    this.hasCustomColors = false;
    this.colors = [this.color];

    for (const particle of this.system.engine.particles) {
      particle.color = this.color;
    }

    this.system.render();
  }

  setParticleTypes(particleTypes) {
    validateParticleTypes(particleTypes);

    this.particleTypes = [...particleTypes];

    const particles = this.system.engine.particles;

    for (let index = 0; index < particles.length; index++) {
      const replacement = this.createParticle();

      replacement.x = particles[index].x;
      replacement.y = particles[index].y;

      particles[index].reset(replacement);
    }

    this.system.render();
  }

  updateParticles(deltaTime = 0) {
    for (const particle of this.system.engine.particles) {
      // Reset particles that have left the bottom of the canvas.
      if (particle.y > this.height + particle.size) {
        const replacement = this.createParticle();

        replacement.y = -replacement.size;
        particle.reset(replacement);

        continue;
      }

      // Handle horizontal wrapping.
      // Skip collision detection during the wrapping frame.
      if (particle.x < -particle.size) {
        particle.x = this.width + particle.size;
        continue;
      } else if (particle.x > this.width + particle.size) {
        particle.x = -particle.size;
        continue;
      }

      if (deltaTime > 0) {
        const previousX = particle.x - particle.vx * deltaTime;
        const previousY = particle.y - particle.vy * deltaTime;

        snowRegistry.handleParticleCollision(
          particle,
          previousX,
          previousY,
        );
      }
    }

    if (deltaTime > 0) {
      snowRegistry.updateMelting(deltaTime);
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
