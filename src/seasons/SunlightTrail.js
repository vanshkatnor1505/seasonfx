
export class SunlightTrail {
  constructor({
    random = Math.random,
    maxParticles = 160,
    emissionRate = 65,
    lifetime = 1.2,
    smoothing = 0.22,
    minDistance = 3,
    maxSpeed = 2200,
  } = {}) {
    if (typeof random !== "function") {
      throw new TypeError("random must be a function");
    }

    if (!Number.isInteger(maxParticles) || maxParticles < 1) {
      throw new RangeError("maxParticles must be a positive integer");
    }

    if (!Number.isFinite(emissionRate) || emissionRate <= 0) {
      throw new RangeError("emissionRate must be positive");
    }

    if (!Number.isFinite(lifetime) || lifetime <= 0) {
      throw new RangeError("lifetime must be positive");
    }

    if (!Number.isFinite(smoothing) || smoothing <= 0 || smoothing > 1) {
      throw new RangeError("smoothing must be between 0 and 1");
    }

    if (!Number.isFinite(minDistance) || minDistance <= 0) {
      throw new RangeError("minDistance must be positive");
    }

    if (!Number.isFinite(maxSpeed) || maxSpeed <= 0) {
      throw new RangeError("maxSpeed must be positive");
    }

    this.random = random;
    this.maxParticles = maxParticles;
    this.emissionRate = emissionRate;
    this.lifetime = lifetime;
    this.smoothing = smoothing;
    this.minDistance = minDistance;
    this.maxSpeed = maxSpeed;

    this.particles = [];

    this.pointer = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      previousX: 0,
      previousY: 0,
      velocityX: 0,
      velocityY: 0,
      speed: 0,
      active: false,
    };

    this.emissionAccumulator = 0;
    this.isDestroyed = false;
  }

  randomBetween(min, max) {
    return min + this.random() * (max - min);
  }

  setPointer(x, y) {
    this.ensureActive();

    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new TypeError("Pointer coordinates must be finite numbers");
    }

    const pointer = this.pointer;

    if (!pointer.active) {
      pointer.x = x;
      pointer.y = y;
      pointer.previousX = x;
      pointer.previousY = y;
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.active = true;

      return;
    }

    pointer.targetX = x;
    pointer.targetY = y;
  }

  clearPointer() {
    if (this.isDestroyed) return;

    this.pointer.active = false;
    this.pointer.speed = 0;
    this.pointer.velocityX = 0;
    this.pointer.velocityY = 0;

    this.emissionAccumulator = 0;
  }

  getParticleCount() {
    return this.particles.length;
  }

  createParticle(x, y, directionX, directionY, speed) {
    const spread = this.randomBetween(-1, 1);

    const perpendicularX = -directionY;
    const perpendicularY = directionX;

    const velocity = this.randomBetween(12, 65);

    return {
      x: x + perpendicularX * spread * 7,
      y: y + perpendicularY * spread * 7,

      vx:
        -directionX * velocity +
        perpendicularX * this.randomBetween(-25, 25),

      vy:
        -directionY * velocity +
        perpendicularY * this.randomBetween(-25, 25),

      size: this.randomBetween(1.2, 3.8),

      opacity: this.randomBetween(0.55, 0.95),

      life: this.lifetime * this.randomBetween(0.7, 1.3),

      maxLife: this.lifetime * 1.3,

      rotation: this.randomBetween(0, Math.PI * 2),

      rotationSpeed: this.randomBetween(-1.5, 1.5),

      sway: this.randomBetween(0.5, 2),

      phase: this.randomBetween(0, Math.PI * 2),

      colorIndex: Math.floor(this.random() * 5),

      speed,
    };
  }

  emitParticles(x, y, directionX, directionY, speed, count) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }

      this.particles.push(
        this.createParticle(
          x,
          y,
          directionX,
          directionY,
          speed
        )
      );
    }
  }

  updatePointer(deltaTime) {
    const pointer = this.pointer;

    if (!pointer.active) return;

    const oldX = pointer.x;
    const oldY = pointer.y;

    const factor = 1 - Math.pow(
      1 - this.smoothing,
      deltaTime * 60
    );

    pointer.x += (pointer.targetX - pointer.x) * factor;
    pointer.y += (pointer.targetY - pointer.y) * factor;

    const dx = pointer.x - oldX;
    const dy = pointer.y - oldY;

    pointer.previousX = oldX;
    pointer.previousY = oldY;

    pointer.velocityX = dx / deltaTime;
    pointer.velocityY = dy / deltaTime;

    pointer.speed = Math.min(
      Math.hypot(pointer.velocityX, pointer.velocityY),
      this.maxSpeed
    );
  }

  updateParticles(deltaTime) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];

      particle.life -= deltaTime;

      if (particle.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      particle.phase += deltaTime * 2;

      particle.x +=
        particle.vx * deltaTime +
        Math.sin(particle.phase) * particle.sway;

      particle.y += particle.vy * deltaTime;

      particle.vx *= Math.pow(0.94, deltaTime * 60);
      particle.vy *= Math.pow(0.94, deltaTime * 60);

      particle.rotation += particle.rotationSpeed * deltaTime;

      particle.opacity = Math.max(
        0,
        Math.min(1, particle.life / particle.maxLife)
      );
    }
  }

  update(deltaTime) {
    this.ensureActive();

    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError(
        "deltaTime must be a non-negative number"
      );
    }

    if (deltaTime === 0) return;

    this.updateParticles(deltaTime);

    if (!this.pointer.active) return;

    this.updatePointer(deltaTime);

    const pointer = this.pointer;

    if (pointer.speed < 8) {
      return;
    }

    const directionLength = Math.hypot(
      pointer.velocityX,
      pointer.velocityY
    );

    if (directionLength === 0) return;

    const directionX = pointer.velocityX / directionLength;
    const directionY = pointer.velocityY / directionLength;

    const velocityFactor = Math.min(
      pointer.speed / this.maxSpeed,
      1
    );

    const rate =
      this.emissionRate *
      (0.35 + velocityFactor * 1.65);

    this.emissionAccumulator += deltaTime * rate;

    const count = Math.floor(this.emissionAccumulator);

    if (count > 0) {
      this.emissionAccumulator -= count;

      this.emitParticles(
        pointer.x,
        pointer.y,
        directionX,
        directionY,
        velocityFactor,
        Math.min(count, 12)
      );
    }
  }

  clear() {
    this.particles.length = 0;
    this.emissionAccumulator = 0;
  }

  ensureActive() {
    if (this.isDestroyed) {
      throw new Error("SunlightTrail has been destroyed");
    }
  }

  destroy() {
    if (this.isDestroyed) return;

    this.clear();
    this.clearPointer();

    this.isDestroyed = true;
  }

  get particleCount() {
    return this.particles.length;
  }
}
