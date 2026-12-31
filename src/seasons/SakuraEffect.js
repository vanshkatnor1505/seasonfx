
import { ParticleSystem } from "../core/ParticleSystem.js";

import {
  createSakuraParticle,
  drawSakuraParticle,
  SAKURA_COLORS,
  SAKURA_PARTICLE_TYPES,
} from "./sakura.js";

function validateColors(colors) {
  if (
    !Array.isArray(colors) ||
    colors.length === 0 ||
    colors.some((color) => typeof color !== "string" || !color.trim())
  ) {
    throw new TypeError("colors must be a non-empty array of valid strings");
  }
}

function validateParticleTypes(particleTypes) {
  if (
    !Array.isArray(particleTypes) ||
    particleTypes.length === 0 ||
    particleTypes.some((type) => !SAKURA_PARTICLE_TYPES.includes(type))
  ) {
    throw new TypeError(
      `particleTypes must contain valid types: ${SAKURA_PARTICLE_TYPES.join(", ")}`,
    );
  }
}

export class SakuraEffect {
  constructor({
    canvas,
    intensity = 50,
    speed = 1,
    wind = 0,
    maxParticles = 200,
    pixelRatio,
    random = Math.random,
    colors = SAKURA_COLORS,
    particleTypes = SAKURA_PARTICLE_TYPES,
    vortexRadius = 160,
    vortexStrength = 1,
    maxBurstParticles = 48,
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

    if (!Number.isFinite(vortexRadius) || vortexRadius <= 0) {
      throw new RangeError("vortexRadius must be positive");
    }

    if (
      !Number.isFinite(vortexStrength) ||
      vortexStrength < 0 ||
      vortexStrength > 3
    ) {
      throw new RangeError("vortexStrength must be between 0 and 3");
    }

    if (!Number.isInteger(maxBurstParticles) || maxBurstParticles < 1) {
      throw new RangeError("maxBurstParticles must be a positive integer");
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

    this.vortexRadius = vortexRadius;
    this.vortexStrength = vortexStrength;
    this.maxBurstParticles = Math.min(maxBurstParticles, maxParticles);

    this.pointer = null;

    this.width = 0;
    this.height = 0;
    this.elapsedTime = 0;
    this.isDestroyed = false;

    this.system = new ParticleSystem({
      canvas,
      drawParticle: drawSakuraParticle,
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
      width: bounds?.width || this.canvas.clientWidth || this.canvas.width,
      height: bounds?.height || this.canvas.clientHeight || this.canvas.height,
    };
  }

  getNormalParticleCount() {
    return this.system.engine.particles.reduce(
      (count, particle) => count + (particle.isBurst ? 0 : 1),
      0,
    );
  }

  getBurstParticleCount() {
    return this.system.engine.particles.reduce(
      (count, particle) => count + (particle.isBurst ? 1 : 0),
      0,
    );
  }

  getTargetParticleCount() {
    return Math.min(
      this.maxParticles,
      Math.round((this.maxParticles * this.intensity) / 100),
    );
  }

  createParticle() {
    const particle = createSakuraParticle({
      width: this.width,
      height: this.height,
      random: this.random,
      particleTypes: this.particleTypes,
    });

    particle.color =
      this.colors[Math.floor(this.random() * this.colors.length)];

    this.applyParticleMotion(particle);

    return particle;
  }

  applyParticleMotion(particle) {
    particle.vx =
      particle.baseVx * this.speed * particle.depth +
      this.wind * particle.depth;

    particle.vy = particle.baseVy * this.speed * particle.depth;
  }

  populate() {
    this.system.spawn(
      () => this.createParticle(),
      this.getTargetParticleCount(),
    );
  }

  removeOldestBurstParticles(count) {
    if (count <= 0) return 0;

    const particles = this.system.engine.particles;
    let removed = 0;

    for (let index = 0; index < particles.length && removed < count; ) {
      if (particles[index].isBurst) {
        particles.splice(index, 1);
        removed++;
      } else {
        index++;
      }
    }

    return removed;
  }

  restoreNormalParticles() {
    const particles = this.system.engine.particles;
    const targetCount = this.getTargetParticleCount();

    let normalCount = this.getNormalParticleCount();

    if (normalCount >= targetCount) return;

    const missing = targetCount - normalCount;

    const availableCapacity = this.maxParticles - particles.length;

    const requiredBurstRemoval = Math.max(
      0,
      missing - availableCapacity,
    );

    if (requiredBurstRemoval > 0) {
      this.removeOldestBurstParticles(requiredBurstRemoval);
    }

    normalCount = this.getNormalParticleCount();

    const remaining = targetCount - normalCount;

    if (remaining > 0) {
      this.system.spawn(
        () => this.createParticle(),
        remaining,
      );
    }
  }

  setIntensity(intensity) {
    if (!Number.isFinite(intensity) || intensity < 1 || intensity > 100) {
      throw new RangeError("intensity must be between 1 and 100");
    }

    this.intensity = intensity;

    const targetCount = this.getTargetParticleCount();
    const particles = this.system.engine.particles;

    let normalCount = this.getNormalParticleCount();

    if (normalCount > targetCount) {
      let removeCount = normalCount - targetCount;

      for (let index = particles.length - 1; index >= 0 && removeCount > 0; ) {
        if (particles[index] && !particles[index].isBurst) {
          particles.splice(index, 1);
          removeCount--;
        } else {
          index--;
        }
      }
    } else if (normalCount < targetCount) {
      this.restoreNormalParticles();
    }

    this.system.render();
  }

  setSpeed(speed) {
    if (!Number.isFinite(speed) || speed <= 0) {
      throw new RangeError("speed must be positive");
    }

    this.speed = speed;

    for (const particle of this.system.engine.particles) {
      if (!particle.isBurst) {
        this.applyParticleMotion(particle);
      }
    }
  }

  setWind(wind) {
    if (!Number.isFinite(wind)) {
      throw new TypeError("wind must be a finite number");
    }

    this.wind = wind;

    for (const particle of this.system.engine.particles) {
      if (!particle.isBurst) {
        this.applyParticleMotion(particle);
      }
    }
  }

  setColors(colors) {
    validateColors(colors);

    this.colors = [...colors];

    for (const particle of this.system.engine.particles) {
      particle.color =
        this.colors[Math.floor(this.random() * this.colors.length)];
    }

    this.system.render();
  }

  setParticleTypes(particleTypes) {
    validateParticleTypes(particleTypes);

    this.particleTypes = [...particleTypes];

    const particles = this.system.engine.particles;

    for (let index = 0; index < particles.length; index++) {
      const previous = particles[index];

      if (previous.isBurst) continue;

      const replacement = this.createParticle();

      replacement.x = previous.x;
      replacement.y = previous.y;
      replacement.rotation = previous.rotation;
      replacement.opacity = previous.opacity;

      particles[index].reset(replacement);
    }

    this.system.render();
  }

  // ==========================================
  // PETAL WHIRL
  // ==========================================

  setPointer(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new TypeError("Pointer coordinates must be finite numbers");
    }

    if (this.isDestroyed) return;

    this.pointer = { x, y };
  }

  clearPointer() {
    this.pointer = null;
  }

  setVortexRadius(radius) {
    if (!Number.isFinite(radius) || radius <= 0) {
      throw new RangeError("vortexRadius must be positive");
    }

    this.vortexRadius = radius;
  }

  setVortexStrength(strength) {
    if (!Number.isFinite(strength) || strength < 0 || strength > 3) {
      throw new RangeError("vortexStrength must be between 0 and 3");
    }

    this.vortexStrength = strength;
  }

  updateVortex(particle, deltaTime) {
    const baseVx =
      particle.baseVx * this.speed * particle.depth +
      this.wind * particle.depth;

    const baseVy = particle.baseVy * this.speed * particle.depth;

    if (!this.pointer || this.vortexStrength === 0) {
      const recovery = 1 - Math.exp(-deltaTime * 4);

      particle.vx += (baseVx - particle.vx) * recovery;
      particle.vy += (baseVy - particle.vy) * recovery;

      return;
    }

    const dx = particle.x - this.pointer.x;
    const dy = particle.y - this.pointer.y;

    const distanceSquared = dx * dx + dy * dy;
    const radiusSquared = this.vortexRadius * this.vortexRadius;

    if (distanceSquared >= radiusSquared) {
      const recovery = 1 - Math.exp(-deltaTime * 4);

      particle.vx += (baseVx - particle.vx) * recovery;
      particle.vy += (baseVy - particle.vy) * recovery;

      return;
    }

    const distance = Math.sqrt(distanceSquared);
    const safeDistance = Math.max(distance, 1);
    const normalizedDistance = distance / this.vortexRadius;

    const falloff = Math.pow(1 - normalizedDistance, 2);

    const tangentX = -dy / safeDistance;
    const tangentY = dx / safeDistance;

    const inwardX = -dx / safeDistance;
    const inwardY = -dy / safeDistance;

    const swirlSpeed =
      105 * this.vortexStrength * particle.depth * falloff;

    const inwardSpeed =
      22 * this.vortexStrength * particle.depth * falloff;

    const targetVx =
      baseVx + tangentX * swirlSpeed + inwardX * inwardSpeed;

    const targetVy =
      baseVy + tangentY * swirlSpeed + inwardY * inwardSpeed;

    const response = 1 - Math.exp(-deltaTime * 5);

    particle.vx += (targetVx - particle.vx) * response;
    particle.vy += (targetVy - particle.vy) * response;
  }

  // ==========================================
  // SAKURA BURST
  // ==========================================

  triggerBurst(x, y, {
    particleCount = 28,
    strength = 1,
  } = {}) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new TypeError("Burst coordinates must be finite numbers");
    }

    if (
      !Number.isInteger(particleCount) ||
      particleCount < 1 ||
      particleCount > this.maxBurstParticles
    ) {
      throw new RangeError(
        `particleCount must be between 1 and ${this.maxBurstParticles}`,
      );
    }

    if (!Number.isFinite(strength) || strength <= 0 || strength > 3) {
      throw new RangeError("Burst strength must be between 0 and 3");
    }

    if (this.isDestroyed) return 0;

    const particles = this.system.engine.particles;

    const normalCount = this.getNormalParticleCount();
    const currentBurstCount = this.getBurstParticleCount();

    const targetCount = this.getTargetParticleCount();

    // Keep a reserved space for normal seasonal particles.
    const burstCapacity = Math.min(
      this.maxBurstParticles,
      Math.max(0, this.maxParticles - Math.min(normalCount, targetCount)),
    );

    const acceptedCount = Math.min(
      particleCount,
      burstCapacity,
    );

    if (acceptedCount <= 0) return 0;

    const burstOverflow = Math.max(
      0,
      currentBurstCount + acceptedCount - burstCapacity,
    );

    if (burstOverflow > 0) {
      this.removeOldestBurstParticles(burstOverflow);
    }

    // Make room if normal particles temporarily exceed their target.
    const totalOverflow =
      particles.length + acceptedCount - this.maxParticles;

    if (totalOverflow > 0) {
      this.removeOldestBurstParticles(totalOverflow);
    }

    const actualCapacity = Math.min(
      acceptedCount,
      this.maxParticles - particles.length,
    );

    for (let index = 0; index < actualCapacity; index++) {
      const particle = this.createParticle();

      const angle =
        (Math.PI * 2 * index) / actualCapacity +
        (this.random() - 0.5) * 0.35;

      const variation = 0.7 + this.random() * 0.6;

      const burstSpeed =
        (85 + this.random() * 155) * strength * variation;

      particle.x = x;
      particle.y = y;

      particle.vx =
        Math.cos(angle) * burstSpeed +
        this.wind * 0.35;

      particle.vy =
        Math.sin(angle) * burstSpeed -
        25 * strength;

      particle.baseVx = particle.vx;
      particle.baseVy = particle.vy;

      particle.life = 1.1 + this.random() * 1.1;
      particle.maxLife = particle.life;

      particle.opacity = 0.95;

      particle.rotationSpeed =
        (this.random() - 0.5) * 5;

      particle.isBurst = true;
      particle.burstGravity = 65 + this.random() * 55;

      particle.swayAmount = 0;
      particle.previousSway = 0;

      this.system.addParticle(particle);
    }

    this.system.render();

    return actualCapacity;
  }

  updateBurstParticle(particle, deltaTime) {
    const drag = Math.exp(-deltaTime * 0.8);

    particle.vx *= drag;

    particle.vy =
      particle.vy * drag +
      particle.burstGravity * deltaTime;

    const lifeRatio = Math.max(
      0,
      particle.life / particle.maxLife,
    );

    particle.opacity = Math.min(1, lifeRatio * 1.8);
  }

  // ==========================================
  // PARTICLE UPDATE
  // ==========================================

  updateParticles(deltaTime = 0) {
    if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
      return;
    }

    this.elapsedTime += deltaTime;

    for (const particle of this.system.engine.particles) {
      if (particle.isBurst) {
        this.updateBurstParticle(particle, deltaTime);
        continue;
      }

      const previousX = particle.x;

      particle.swayPhase +=
        deltaTime * particle.swaySpeed * this.speed;

      const sway =
        Math.sin(particle.swayPhase) *
        particle.swayAmount *
        particle.depth;

      particle.x += sway - (particle.previousSway ?? 0);
      particle.previousSway = sway;

      particle.flutterPhase +=
        deltaTime * particle.flutterSpeed * this.speed;

      particle.rotation +=
        Math.sin(particle.flutterPhase) * deltaTime * 0.7;

      this.updateVortex(particle, deltaTime);

      if (particle.x < -particle.size * 2) {
        particle.x = this.width + particle.size * 2;
        particle.previousSway = 0;
      } else if (particle.x > this.width + particle.size * 2) {
        particle.x = -particle.size * 2;
        particle.previousSway = 0;
      }

      if (particle.y > this.height + particle.size * 2) {
        const replacement = this.createParticle();

        replacement.x = previousX;
        replacement.y = -replacement.size * 2;
        replacement.previousSway = 0;

        particle.reset(replacement);
      }
    }
  }

  // ==========================================
  // LIFECYCLE
  // ==========================================

  resize(width, height) {
    if (this.isDestroyed) {
      throw new Error("SakuraEffect has been destroyed");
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
      throw new Error("SakuraEffect has been destroyed");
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
      throw new Error("SakuraEffect has been destroyed");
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

    this.pointer = null;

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

