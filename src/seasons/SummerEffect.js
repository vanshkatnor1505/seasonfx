
import { ParticleSystem } from "../core/ParticleSystem.js";

import {
  createSummerParticle,
  drawSummerParticle,
  SUMMER_COLORS,
  SUMMER_PARTICLE_TYPES,
} from "./summer.js";

import { SunRayRenderer } from "./SunRayRenderer.js";
import { SunlightTrail } from "./SunlightTrail.js";
import { SunlightTrailRenderer } from "./SunlightTrailRenderer.js";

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
    particleTypes = ["dust", "mote", "spark", "orb"],
    rayCount = 7,
    rayIntensity = 0.65,
    trailMaxParticles = 65,
    trailGlowStrength = .3,
    trailRibbonWidth = 8,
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
      throw new TypeError("wind must be a finite number");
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
      onUpdate: (deltaTime) => this.updateParticles(deltaTime),
    });

    this.context = this.system.renderer.context;

    if (!this.context) {
      throw new Error("Unable to acquire 2D canvas context");
    }

    this.sunRayRenderer = new SunRayRenderer({
      random,
      rayCount,
      intensity: rayIntensity,
      speed,
    });

    this.sunlightTrail = new SunlightTrail({
      random,
      maxParticles: trailMaxParticles,
    });

    this.sunlightTrailRenderer = new SunlightTrailRenderer({
      colors: this.colors,
      glowStrength: trailGlowStrength,
      ribbonWidth: trailRibbonWidth,
    });

    const bounds = this.getCanvasSize();

    this.resize(bounds.width, bounds.height);
    this.populate();

    // Extend the existing renderer rather than adding another RAF loop.
    this.baseRender = this.system.render.bind(this.system);

    this.system.render = () => {
      if (this.isDestroyed) return;

      this.baseRender();

      this.sunRayRenderer.render(this.context);
      this.sunlightTrailRenderer.render(
        this.context,
        this.sunlightTrail
      );
    };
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

  getTargetCount() {
    return Math.min(
      this.maxParticles,
      Math.round(this.maxParticles * this.intensity / 100)
    );
  }

  createParticle() {
    const particle = createSummerParticle({
      width: this.width,
      height: this.height,
      random: this.random,
      particleTypes: this.particleTypes,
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
    const depth = particle.depth ?? 1;

    particle.vx =
      (particle.baseVx * this.speed + this.wind) * depth;

    particle.vy =
      particle.baseVy * this.speed * depth;
  }

  populate() {
    this.system.spawn(
      () => this.createParticle(),
      this.getTargetCount()
    );
  }

  setPointer(x, y) {
    this.ensureActive();
    this.sunlightTrail.setPointer(x, y);
  }

  clearPointer() {
    if (this.isDestroyed) return;
    this.sunlightTrail.clearPointer();
  }

  setIntensity(intensity) {
    this.ensureActive();

    if (!Number.isFinite(intensity) || intensity < 1 || intensity > 100) {
      throw new RangeError("intensity must be between 1 and 100");
    }

    this.intensity = intensity;

    const targetCount = this.getTargetCount();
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
    this.ensureActive();

    if (!Number.isFinite(speed) || speed <= 0) {
      throw new RangeError("speed must be positive");
    }

    this.speed = speed;

    for (const particle of this.system.engine.particles) {
      this.applyParticleMotion(particle);
    }

    this.sunRayRenderer.setSpeed(speed);
  }

  setWind(wind) {
    this.ensureActive();

    if (!Number.isFinite(wind)) {
      throw new TypeError("wind must be a finite number");
    }

    this.wind = wind;

    for (const particle of this.system.engine.particles) {
      this.applyParticleMotion(particle);
    }
  }

  setColors(colors) {
    this.ensureActive();
    validateColors(colors);

    this.colors = [...colors];

    for (const particle of this.system.engine.particles) {
      particle.color =
        this.colors[
          Math.floor(this.random() * this.colors.length)
        ];
    }

    this.sunlightTrailRenderer.setColors(this.colors);
    this.system.render();
  }

  setParticleTypes(particleTypes) {
    this.ensureActive();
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
      throw new RangeError(
        "deltaTime must be a non-negative number"
      );
    }

    this.sunRayRenderer.update(deltaTime);
    this.sunlightTrail.update(deltaTime);

    if (deltaTime === 0) return;

    for (const particle of this.system.engine.particles) {
      const depth = particle.depth ?? 1;

      particle.phase +=
        deltaTime * particle.floatSpeed * this.speed;

      const verticalAmplitude = particle.drift * 5 * depth;

      const nextVerticalOffset =
        Math.sin(particle.phase) * verticalAmplitude;

      particle.y +=
        nextVerticalOffset - (particle.verticalOffset ?? 0);

      particle.verticalOffset = nextVerticalOffset;

      const horizontalAmplitude = particle.drift * 7 * depth;

      const nextHorizontalOffset =
        Math.cos(particle.phase * 0.65) * horizontalAmplitude;

      let wrappedHorizontally = false;

      if (
        particle.x > this.width + particle.size ||
        particle.x < -particle.size
      ) {
        particle.x =
          particle.x > this.width + particle.size
            ? -particle.size
            : this.width + particle.size;
        particle.swayOffset = 0;
        wrappedHorizontally = true;
      } else {
        particle.x +=
          nextHorizontalOffset - (particle.swayOffset ?? 0);
      }

      particle.swayOffset = wrappedHorizontally
        ? 0
        : nextHorizontalOffset;

      particle.opacityPhase +=
        deltaTime * particle.opacitySpeed;

      particle.opacity = Math.max(
        0.15,
        Math.min(
          1,
          particle.baseOpacity +
            Math.sin(particle.opacityPhase) * 0.13
        )
      );

      particle.rotation += particle.rotationSpeed * deltaTime;

      if (particle.x < -particle.size) {
        particle.x = this.width + particle.size;
        particle.swayOffset = 0;
      } else if (particle.x > this.width + particle.size) {
        particle.x = -particle.size;
        particle.swayOffset = 0;
      }

      if (particle.y < -particle.size) {
        particle.y = this.height + particle.size;
        particle.verticalOffset = 0;
      } else if (particle.y > this.height + particle.size) {
        particle.y = -particle.size;
        particle.verticalOffset = 0;
      }
    }
  }

  resize(width, height) {
    this.ensureActive();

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
    this.sunRayRenderer.resize(width, height);
  }

  start() {
    this.ensureActive();
    this.system.start();
  }

  pause() {
    if (!this.isDestroyed) {
      this.system.pause();
    }
  }

  resume() {
    this.ensureActive();
    this.system.resume();
  }

  stop() {
    if (!this.isDestroyed) {
      this.system.stop();
    }
  }

  ensureActive() {
    if (this.isDestroyed) {
      throw new Error("SummerEffect has been destroyed");
    }
  }

  destroy() {
    if (this.isDestroyed) return;

    this.system.destroy();
    this.sunRayRenderer.destroy();
    this.sunlightTrail.destroy();
    this.sunlightTrailRenderer.destroy();

    this.isDestroyed = true;
  }

  get particleCount() {
    return this.system.particleCount;
  }

  get trailParticleCount() {
    return this.sunlightTrail.particleCount;
  }

  get isRunning() {
    return this.system.isRunning;
  }

  get isPaused() {
    return this.system.isPaused;
  }
}
