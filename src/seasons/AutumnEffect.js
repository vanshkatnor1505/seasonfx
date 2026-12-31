
import { ParticleSystem } from "../core/ParticleSystem.js";

import {
  createAutumnLeaf,
  drawAutumnLeaf,
  AUTUMN_COLORS,
  AUTUMN_LEAF_TYPES
} from "./autumn.js";

import { autumnRegistry } from "./AutumnRegistry.js";

const AUTUMN_LEAF_SCALE = 0.68;

function validateColors(colors) {
  if (
    !Array.isArray(colors) ||
    colors.length === 0 ||
    colors.some(
      (color) => typeof color !== "string" || !color.trim()
    )
  ) {
    throw new TypeError("colors must be a non-empty array of valid strings");
  }
}

function validateLeafTypes(leafTypes) {
  if (
    !Array.isArray(leafTypes) ||
    leafTypes.length === 0 ||
    leafTypes.some(
      (type) => !AUTUMN_LEAF_TYPES.includes(type)
    )
  ) {
    throw new TypeError(
      `leafTypes must contain valid types: ${AUTUMN_LEAF_TYPES.join(", ")}`
    );
  }
}

export class AutumnEffect {
  constructor({
    canvas,
    intensity = 50,
    speed = 1,
    wind = 0,
    maxParticles = 200,
    pixelRatio,
    random = Math.random,
    colors = AUTUMN_COLORS,
    leafTypes = AUTUMN_LEAF_TYPES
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
    validateLeafTypes(leafTypes);

    this.canvas = canvas;
    this.intensity = intensity;
    this.speed = speed;
    this.wind = wind;
    this.maxParticles = maxParticles;
    this.random = random;
    this.colors = [...colors];
    this.leafTypes = [...leafTypes];

    this.width = 0;
    this.height = 0;
    this.isDestroyed = false;

    this.system = new ParticleSystem({
      canvas,
      drawParticle: drawAutumnLeaf,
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
    const particle = createAutumnLeaf({
      width: this.width,
      height: this.height,
      random: this.random,
      leafTypes: this.leafTypes
    });

    particle.leafType =
      this.leafTypes[
        Math.floor(this.random() * this.leafTypes.length)
      ];

    particle.size *= AUTUMN_LEAF_SCALE;

    particle.baseVx = particle.vx;
    particle.baseVy = particle.vy;

    particle.color =
      this.colors[
        Math.floor(this.random() * this.colors.length)
      ];

    this.applyParticleMotion(particle);

    particle.widthScale = 0.72 + this.random() * 0.35;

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

  setLeafTypes(leafTypes) {
    validateLeafTypes(leafTypes);

    this.leafTypes = [...leafTypes];

    for (const particle of this.system.engine.particles) {
      particle.leafType =
        this.leafTypes[
          Math.floor(this.random() * this.leafTypes.length)
        ];
    }

    this.system.render();
  }

  updateParticles(deltaTime = 0) {
    const particles = this.system.engine.particles;

    const canvasBounds = this.canvas.getBoundingClientRect?.();

    const offsetX = canvasBounds?.left ?? 0;
    const offsetY = canvasBounds?.top ?? 0;

    const hasDeltaTime =
      Number.isFinite(deltaTime) && deltaTime > 0;

    for (const particle of particles) {
      // Reconstruct the position before the engine updated this particle.
      const previousX = hasDeltaTime
        ? particle.x - particle.vx * deltaTime
        : particle.x;

      const previousY = hasDeltaTime
        ? particle.y - particle.vy * deltaTime
        : particle.y;

      // Convert canvas-local coordinates into viewport coordinates.
      const viewportPreviousX = previousX + offsetX;
      const viewportPreviousY = previousY + offsetY;

      const viewportCurrentX = particle.x + offsetX;
      const viewportCurrentY = particle.y + offsetY;

      // Check whether this leaf landed on a registered surface.
      const landed = hasDeltaTime && autumnRegistry.handleParticleCollision(
        {
          ...particle,
          x: viewportCurrentX,
          y: viewportCurrentY
        },
        viewportPreviousX,
        viewportPreviousY
      );

      if (landed) {
        // Replace the landed leaf so the background keeps flowing.
        const replacement = this.createParticle();

        replacement.y = -replacement.size;

        particle.reset(replacement);

        continue;
      }

      // Horizontal wrapping.
      if (particle.x < -particle.size) {
        particle.x = this.width + particle.size;
      } else if (particle.x > this.width + particle.size) {
        particle.x = -particle.size;
      }

      // Recycle leaves that reach the bottom.
      if (particle.y > this.height + particle.size) {
        const replacement = this.createParticle();

        replacement.y = -replacement.size;

        particle.reset(replacement);
      }
    }
  }

  resize(width, height) {
    if (this.isDestroyed) {
      throw new Error("AutumnEffect has been destroyed");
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
      throw new Error("AutumnEffect has been destroyed");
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
      throw new Error("AutumnEffect has been destroyed");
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
