
import { ParticleSystem } from "../core/ParticleSystem.js";

import {
  createSummerParticle,
  drawSummerParticle,
  SUMMER_COLORS,
  SUMMER_PARTICLE_TYPES
} from "./summer.js";

function validateColors(colors) {
  if (
    !Array.isArray(colors) ||
    colors.length === 0 ||
    colors.some(
      (color) => typeof color !== "string" || !color.trim()
    )
  ) {
    throw new TypeError(
      "colors must be a non-empty array of valid strings"
    );
  }
}

function validateParticleTypes(particleTypes) {
  if (
    !Array.isArray(particleTypes) ||
    particleTypes.length === 0 ||
    particleTypes.some(
      (type) => !SUMMER_PARTICLE_TYPES.includes(type)
    )
  ) {
    throw new TypeError(
      `particleTypes must contain valid types: ${SUMMER_PARTICLE_TYPES.join(", ")}`
    );
  }
}

export class SummerEffect {
  constructor({
    canvas,
    intensity = 50,
    speed = 1,
    wind = 0,
    maxParticles = 200,
    pixelRatio,
    random = Math.random,
    colors = SUMMER_COLORS,
    particleTypes = SUMMER_PARTICLE_TYPES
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

    if (!Number.isInteger(maxParticles) || maxParticles < 1) {
      throw new RangeError("maxParticles must be a positive integer");
    }

    if (typeof random !== "function") {
      throw new TypeError("random must be a function");
    }

    validateColors(colors);
    validateParticleTypes(particleTypes);

    this.canvas = canvas;
    this.intensity = intensity;
    this.speed = speed;
    this.wind = wind;
    this.maxParticles = maxParticles;
    this.random = random;
    this.colors = [...colors];
    this.particleTypes = [...particleTypes];

    this.width = 0;
    this.height = 0;
    this.isDestroyed = false;

    this.system = new ParticleSystem({
      canvas,
      drawParticle: drawSummerParticle,
      maxParticles,
      pixelRatio,
      onUpdate: (deltaTime) => this.updateParticles(deltaTime)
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
    const particle = createSummerParticle({
      width: this.width,
      height: this.height,
      random: this.random,
      particleTypes: this.particleTypes
    });

    particle.baseVx = particle.vx;
    particle.baseVy = particle.vy;
    particle.baseSize = particle.size;
    particle.swayOffset = 0;
    particle.verticalOffset = 0;

    particle.color =
      this.colors[
        Math.floor(this.random() * this.colors.length)
      ];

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

  setColors(colors) {
    validateColors(colors);

    this.colors = [...colors];

    for (const particle of this.system.engine.particles) {
      particle.color =
        this.colors[
          Math.floor(this.random() * this.colors.length)
        ];
    }

    this.system.render();
  }

  setParticleTypes(particleTypes) {
    validateParticleTypes(particleTypes);

    this.particleTypes = [...particleTypes];

    for (const particle of this.system.engine.particles) {
      particle.particleType =
        this.particleTypes[
          Math.floor(this.random() * this.particleTypes.length)
        ];

      particle.size = particle.baseSize;
    }

    this.system.render();
  }

  updateParticles(deltaTime = 0) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("deltaTime must be a non-negative number");
    }

    for (const particle of this.system.engine.particles) {
      if (deltaTime > 0) {
        // Advance the particle's independent floating phase.
        particle.phase +=
          deltaTime * particle.floatSpeed * this.speed;

        // Gentle vertical floating motion.
        const verticalAmplitude = particle.drift * 5;

        const nextVerticalOffset =
          Math.sin(particle.phase) * verticalAmplitude;

        particle.y +=
          nextVerticalOffset - (particle.verticalOffset ?? 0);

        particle.verticalOffset = nextVerticalOffset;

        // Gentle horizontal sway.
        const horizontalAmplitude = particle.drift * 4;

        const nextHorizontalOffset =
          Math.cos(particle.phase * 0.7) * horizontalAmplitude;

        particle.x +=
          nextHorizontalOffset - particle.swayOffset;

        particle.swayOffset = nextHorizontalOffset;
      }

      // Wrap around horizontal boundaries.
      if (particle.x < -particle.size) {
        particle.x = this.width + particle.size;
      } else if (particle.x > this.width + particle.size) {
        particle.x = -particle.size;
      }

      // Wrap vertically.
      if (particle.y < -particle.size) {
        particle.y = this.height + particle.size;
      } else if (particle.y > this.height + particle.size) {
        particle.y = -particle.size;
      }
    }
  }

  resize(width, height) {
    if (this.isDestroyed) {
      throw new Error("SummerEffect has been destroyed");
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
      throw new Error("SummerEffect has been destroyed");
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
      throw new Error("SummerEffect has been destroyed");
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
