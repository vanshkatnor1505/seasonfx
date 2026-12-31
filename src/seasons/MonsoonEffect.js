
import { ParticleSystem } from "../core/ParticleSystem.js";

import { monsoonRegistry } from "./MonsoonRegistry.js";

import {
  createMonsoonParticle,
  drawMonsoonParticle,
  MONSOON_COLORS,
  MONSOON_PARTICLE_TYPES,
} from "./monsoon.js";

function validateRange(value, name, min, max = Infinity) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(
      `${name} must be between ${min} and ${max}`,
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
      "colors must be a non-empty array of valid strings",
    );
  }
}

function validateParticleTypes(types) {
  if (
    !Array.isArray(types) ||
    types.length === 0 ||
    types.some((type) => !MONSOON_PARTICLE_TYPES.includes(type))
  ) {
    throw new TypeError(
      "particleTypes must contain valid monsoon particle types",
    );
  }
}

export class MonsoonEffect {
  constructor({
    canvas,
    intensity = 50,
    speed = 1,
    wind = 0,
    maxParticles = 250,
    pixelRatio,
    random = Math.random,
    colors = MONSOON_COLORS,
    particleTypes = MONSOON_PARTICLE_TYPES,
  } = {}) {
    if (!canvas || typeof canvas.getContext !== "function") {
      throw new TypeError("A valid canvas element is required");
    }

    validateRange(intensity, "intensity", 1, 100);
    validateRange(speed, "speed", 0.01);
    validateRange(wind, "wind", -100, 100);

    if (!Number.isInteger(maxParticles) || maxParticles < 1) {
      throw new RangeError(
        "maxParticles must be a positive integer",
      );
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

    this.elapsed = 0;
    this.gust = 0;
    this.gustTarget = 0;
    this.gustTimer = 0;

    this.destroyed = false;

    this.system = new ParticleSystem({
      canvas,
      maxParticles,
      drawParticle: drawMonsoonParticle,
      onUpdate: (deltaTime) => {
        this.updateParticles(deltaTime);
      },
      pixelRatio,
    });

    this.resize();
  }

  randomBetween(min, max) {
    return min + this.random() * (max - min);
  }

  getCanvasSize() {
    const rect = this.canvas.getBoundingClientRect();

    return {
      width: rect.width || this.canvas.clientWidth,
      height: rect.height || this.canvas.clientHeight,
    };
  }

  getWindFactor() {
    return this.wind / 100 + this.gust;
  }

  createParticle(type) {
    const particle = createMonsoonParticle({
      width: this.width,
      height: this.height,
      random: this.random,
      particleTypes: type ? [type] : this.particleTypes,
    });

    particle.color =
      this.colors[
        Math.floor(this.random() * this.colors.length)
      ];

    particle.baseOpacity = particle.opacity;

    this.applyWind(particle);

    return particle;
  }

  applyWind(particle) {
    const windFactor = this.getWindFactor();

    if (particle.type === "rain") {
      particle.motionX =
        particle.baseMotionX + windFactor * 210;
    } else if (particle.type === "drizzle") {
      particle.motionX =
        particle.baseMotionX + windFactor * 85;
    } else if (particle.type === "mist") {
      particle.motionX =
        particle.baseMotionX + windFactor * 30;
    }

    particle.windAngle = Math.atan2(
      particle.motionX,
      Math.max(particle.motionY, 1),
    );
  }

  populate() {
    if (this.destroyed || this.width <= 0 || this.height <= 0) {
      return;
    }

    const count = Math.max(
      1,
      Math.round(
        this.maxParticles * (this.intensity / 100),
      ),
    );

    this.system.clear();

    for (let i = 0; i < count; i++) {
      this.system.addParticle(this.createParticle());
    }

    this.system.render();
  }

  updateWind(elapsed) {
    this.gustTimer -= elapsed;

    if (this.gustTimer <= 0) {
      this.gustTarget = this.randomBetween(-0.3, 0.3);
      this.gustTimer = this.randomBetween(3, 7);
    }

    const response = Math.min(1, elapsed * 0.65);

    this.gust +=
      (this.gustTarget - this.gust) * response;
  }

  createSplashAt(x, y) {
    const splash = this.createParticle("splash");

    splash.x = x;
    splash.y = y;
    splash.age = 0;
    splash.opacity = splash.baseOpacity;

    return splash;
  }

  /**
   * Detects whether a falling particle has hit
   * a registered surface.
   */
  handleSurfaceImpact(particle, previousX, previousY) {
    if (
      particle.type !== "rain" &&
      particle.type !== "drizzle"
    ) {
      return false;
    }

    return monsoonRegistry.handleParticleCollision(
      particle,
      previousX,
      previousY,
    );
  }

  updateParticles(deltaTime) {
    if (
      this.destroyed ||
      !Number.isFinite(deltaTime) ||
      deltaTime <= 0
    ) {
      return;
    }

    const elapsed = Math.min(deltaTime, 0.05) * this.speed;

    this.elapsed += elapsed;

    this.updateWind(elapsed);

    const particles = this.system.particles;

    for (let i = 0; i < particles.length; i++) {
      const particle = particles[i];

      particle.age += elapsed;

      if (
        particle.type === "rain" ||
        particle.type === "drizzle"
      ) {
        this.applyWind(particle);

        // Save position before moving.
        const previousX = particle.x;
        const previousY = particle.y;

        particle.x += particle.motionX * elapsed;
        particle.y += particle.motionY * elapsed;

        if (particle.type === "rain") {
          const variation =
            0.9 +
            Math.sin(
              this.elapsed * 1.5 + particle.x * 0.015,
            ) * 0.1;

          particle.opacity =
            particle.baseOpacity * variation;
        }

        // Check selected cards/divs before ground impact.
        const hitSurface = this.handleSurfaceImpact(
          particle,
          previousX,
          previousY,
        );

        if (hitSurface) {
          // The surface renderer owns this impact.
          // Recycle the original raindrop.
          particles[i] = this.createParticle(
            particle.type,
          );

          continue;
        }

        // Normal ground impact.
        if (particle.y >= this.height) {
          if (
            particle.type === "rain" &&
            this.particleTypes.includes("splash")
          ) {
            particles[i] = this.createSplashAt(
              particle.x,
              this.height - 2,
            );
          } else {
            particles[i] = this.createParticle(
              particle.type,
            );
          }

          continue;
        }

        if (
          particle.x < -70 ||
          particle.x > this.width + 70
        ) {
          particles[i] = this.createParticle(
            particle.type,
          );
        }
      } else if (particle.type === "splash") {
        particle.x += particle.motionX * elapsed;
        particle.y += particle.motionY * elapsed;

        particle.motionY += 340 * elapsed;

        if (
          particle.age >= particle.duration ||
          particle.y > this.height + 15
        ) {
          particles[i] = this.createParticle("rain");
        }
      } else if (particle.type === "mist") {
        this.applyWind(particle);

        particle.x += particle.motionX * elapsed;
        particle.y += particle.motionY * elapsed;

        const progress =
          particle.age / particle.duration;

        particle.opacity =
          particle.baseOpacity *
          Math.max(
            0.05,
            Math.sin(progress * Math.PI),
          );

        if (
          particle.age >= particle.duration ||
          particle.x > this.width + 100 ||
          particle.x < -100
        ) {
          particles[i] = this.createParticle("mist");
        }
      }
    }
  }

  setIntensity(value) {
    validateRange(value, "intensity", 1, 100);

    this.intensity = value;

    if (!this.destroyed) {
      this.populate();
    }
  }

  setSpeed(value) {
    validateRange(value, "speed", 0.01);

    this.speed = value;
  }

  setWind(value) {
    validateRange(value, "wind", -100, 100);

    this.wind = value;

    if (this.destroyed) return;

    for (const particle of this.system.particles) {
      this.applyWind(particle);
    }
  }

  setColors(colors) {
    validateColors(colors);

    this.colors = [...colors];

    if (this.destroyed) return;

    for (const particle of this.system.particles) {
      particle.color =
        this.colors[
          Math.floor(this.random() * this.colors.length)
        ];
    }

    this.system.render();
  }

  setParticleTypes(types) {
    validateParticleTypes(types);

    this.particleTypes = [...types];

    if (!this.destroyed) {
      this.populate();
    }
  }

  resize(width, height) {
    if (this.destroyed) {
      throw new Error(
        "Cannot resize a destroyed MonsoonEffect",
      );
    }

    const size =
      Number.isFinite(width) &&
      width > 0 &&
      Number.isFinite(height) &&
      height > 0
        ? { width, height }
        : this.getCanvasSize();

    if (
      !Number.isFinite(size.width) ||
      size.width <= 0 ||
      !Number.isFinite(size.height) ||
      size.height <= 0
    ) {
      return;
    }

    const previousWidth = this.width;
    const previousHeight = this.height;

    this.width = size.width;
    this.height = size.height;

    this.system.resize(this.width, this.height);

    if (previousWidth <= 0 || previousHeight <= 0) {
      this.populate();
      return;
    }

    const scaleX = this.width / previousWidth;
    const scaleY = this.height / previousHeight;

    for (const particle of this.system.particles) {
      particle.x *= scaleX;
      particle.y *= scaleY;
    }

    this.system.render();
  }

  start() {
    if (this.destroyed) {
      throw new Error(
        "Cannot start a destroyed MonsoonEffect",
      );
    }

    this.system.start();
  }

  pause() {
    if (!this.destroyed) {
      this.system.pause();
    }
  }

  resume() {
    if (this.destroyed) {
      throw new Error(
        "Cannot resume a destroyed MonsoonEffect",
      );
    }

    this.system.resume();
  }

  stop() {
    if (!this.destroyed) {
      this.system.stop();
    }
  }

  destroy() {
    if (this.destroyed) return;

    this.system.destroy();

    this.destroyed = true;
    this.system = null;
    this.canvas = null;
  }

  get particleCount() {
    return this.system?.particleCount ?? 0;
  }

  get isRunning() {
    return this.system?.isRunning ?? false;
  }

  get isPaused() {
    return this.system?.isPaused ?? false;
  }
}
