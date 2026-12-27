
import { Particle } from "./Particle.js";

export class ParticleEngine {
  constructor({ maxParticles = 500 } = {}) {
    if (!Number.isInteger(maxParticles) || maxParticles < 1) {
      throw new RangeError("maxParticles must be a positive integer");
    }

    this.maxParticles = maxParticles;
    this.particles = [];
  }

  // Add an existing particle to the engine
  addParticle(particle) {
    if (!(particle instanceof Particle)) {
      throw new TypeError("Expected an instance of Particle");
    }

    if (this.particles.length >= this.maxParticles) {
      return false;
    }

    this.particles.push(particle);
    return true;
  }

  // Generate multiple particles using a factory function
  spawn(factory, count = 1) {
    if (typeof factory !== "function") {
      throw new TypeError("factory must be a function");
    }

    if (!Number.isInteger(count) || count < 0) {
      throw new RangeError("count must be a non-negative integer");
    }

    let spawned = 0;

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        break;
      }

      const particle = factory(i);

      if (!(particle instanceof Particle)) {
        throw new TypeError(
          "Particle factory must return a Particle instance"
        );
      }

      this.particles.push(particle);
      spawned++;
    }

    return spawned;
  }

  // Update every particle
  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("deltaTime must be a non-negative finite number");
    }

    for (const particle of this.particles) {
      particle.update(deltaTime);
    }

    this.removeDeadParticles();
  }

  // Remove expired particles
  removeDeadParticles() {
    this.particles = this.particles.filter(
      (particle) => particle.isAlive
    );
  }

  // Remove all particles
  clear() {
    this.particles = [];
  }

  // Get the current particle count
  get count() {
    return this.particles.length;
  }
}
