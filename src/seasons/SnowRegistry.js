
import { SnowAccumulator } from "./SnowAccumulator.js";

export class SnowRegistry {
  constructor({
    maxSurfaces = 100,
    maxHeight = 18,
    accumulation = 0.8,
    resolution = 4,
  } = {}) {
    if (!Number.isInteger(maxSurfaces) || maxSurfaces < 1) {
      throw new RangeError("maxSurfaces must be a positive integer");
    }

    this.maxSurfaces = maxSurfaces;
    this.maxHeight = maxHeight;
    this.accumulation = accumulation;
    this.resolution = resolution;

    this.surfaces = new Map();
    this.nextId = 1;
  }

  notify(surface) {
    if (typeof surface.onChange === "function") {
      surface.onChange(surface.accumulator);
    }
  }

  register(element, options = {}) {
    if (!element || typeof element.getBoundingClientRect !== "function") {
      throw new TypeError("A valid surface element is required");
    }

    if (this.surfaces.size >= this.maxSurfaces) {
      throw new Error("Maximum registered snow surfaces reached");
    }

    const bounds = element.getBoundingClientRect();

    if (
      !Number.isFinite(bounds.width) ||
      !Number.isFinite(bounds.height) ||
      bounds.width <= 0 ||
      bounds.height <= 0
    ) {
      throw new RangeError("Surface dimensions must be positive");
    }

    if (
      options.onChange !== undefined &&
      typeof options.onChange !== "function"
    ) {
      throw new TypeError("onChange must be a function");
    }

    const id = this.nextId++;

    const accumulator = new SnowAccumulator({
      width: bounds.width,
      maxHeight: options.maxHeight ?? this.maxHeight,
      accumulation: options.accumulation ?? this.accumulation,
      resolution: options.resolution ?? this.resolution,
    });

    const surface = {
      id,
      element,
      accumulator,
      bounds: {
        left: bounds.left,
        right: bounds.right,
        top: bounds.top,
        bottom: bounds.bottom,
        width: bounds.width,
        height: bounds.height,
      },
      meltOnHover: options.meltOnHover ?? true,
      isHovered: false,
      onChange: options.onChange ?? null,
    };

    this.surfaces.set(id, surface);

    this.notify(surface);

    return id;
  }

  unregister(id) {
    const surface = this.surfaces.get(id);

    if (!surface) {
      return false;
    }

    surface.accumulator.clear();
    this.notify(surface);
    this.surfaces.delete(id);

    return true;
  }

  getSurface(id) {
    return this.surfaces.get(id) ?? null;
  }

  updateSurface(id) {
    const surface = this.surfaces.get(id);

    if (!surface) {
      return false;
    }

    const bounds = surface.element.getBoundingClientRect();

    if (
      !Number.isFinite(bounds.width) ||
      !Number.isFinite(bounds.height) ||
      bounds.width <= 0 ||
      bounds.height <= 0
    ) {
      return false;
    }

    const previousWidth = surface.bounds.width;

    surface.bounds = {
      left: bounds.left,
      right: bounds.right,
      top: bounds.top,
      bottom: bounds.bottom,
      width: bounds.width,
      height: bounds.height,
    };

    surface.accumulator.resize(bounds.width);

    if (previousWidth !== bounds.width) {
      this.notify(surface);
    }

    return true;
  }

  updateAll() {
    for (const [id, surface] of this.surfaces) {
      if (surface.element.isConnected === false) {
        this.unregister(id);
        continue;
      }

      this.updateSurface(id);
    }
  }

  handleParticleCollision(particle, previousX, previousY) {
    if (
      !particle ||
      !Number.isFinite(particle.x) ||
      !Number.isFinite(particle.y) ||
      !Number.isFinite(previousX) ||
      !Number.isFinite(previousY)
    ) {
      return false;
    }

    const movementY = particle.y - previousY;

    if (movementY <= 0) return false;

    const radius = Number.isFinite(particle.size)
      ? Math.max(0, particle.size)
      : 0;

    let earliestCollision = null;

    for (const surface of this.surfaces.values()) {
      const { bounds } = surface;

      let collisionY;

      if (previousY <= bounds.top && particle.y >= bounds.top) {
        collisionY = bounds.top;
      } else if (
        previousY + radius <= bounds.top &&
        particle.y + radius >= bounds.top
      ) {
        collisionY = bounds.top - radius;
      } else {
        continue;
      }

      const progress = (collisionY - previousY) / movementY;

      const collisionX = previousX + (particle.x - previousX) * progress;

      if (
        collisionX + radius < bounds.left ||
        collisionX - radius >= bounds.right
      ) {
        continue;
      }

      if (!earliestCollision || progress < earliestCollision.progress) {
        earliestCollision = {
          surface,
          progress,
          collisionX,
        };
      }
    }

    if (!earliestCollision) return false;

    const { surface, collisionX } = earliestCollision;

    const relativeX = Math.max(
      0,
      Math.min(
        surface.bounds.width - 0.000001,
        collisionX - surface.bounds.left,
      ),
    );

    const contribution =
      radius === 0
        ? 1
        : Math.max(0.5, radius * 0.35);

    surface.accumulator.addSnow(
      relativeX,
      contribution,
    );

    this.notify(surface);

    return true;
  }

  setHovered(id, hovered) {
    const surface = this.surfaces.get(id);

    if (!surface) {
      return false;
    }

    surface.isHovered = Boolean(hovered);

    return true;
  }

  updateMelting(deltaTime, rate = 1) {
    for (const surface of this.surfaces.values()) {
      if (surface.meltOnHover && surface.isHovered) {
        surface.accumulator.melt(deltaTime, rate);
        this.notify(surface);
      }
    }
  }

  clear() {
    for (const surface of this.surfaces.values()) {
      surface.accumulator.clear();
      this.notify(surface);
    }

    this.surfaces.clear();
    this.nextId = 1;
  }

  get size() {
    return this.surfaces.size;
  }
}

export const snowRegistry = new SnowRegistry();