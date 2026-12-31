
export class MonsoonRegistry {
  constructor({ maxSurfaces = 100 } = {}) {
    if (!Number.isInteger(maxSurfaces) || maxSurfaces < 1) {
      throw new RangeError(
        "maxSurfaces must be a positive integer",
      );
    }

    this.maxSurfaces = maxSurfaces;
    this.surfaces = new Map();
    this.nextId = 1;
  }

  register(element, options = {}) {
    if (
      !element ||
      typeof element.getBoundingClientRect !== "function"
    ) {
      throw new TypeError("A valid surface element is required");
    }

    if (this.surfaces.size >= this.maxSurfaces) {
      throw new Error("Maximum registered monsoon surfaces reached");
    }

    if (
      options.onImpact !== undefined &&
      typeof options.onImpact !== "function"
    ) {
      throw new TypeError("onImpact must be a function");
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

    const id = this.nextId++;

    const surface = {
      id,
      element,
      bounds: this.createBounds(bounds),
      onImpact: options.onImpact ?? null,
      enabled: options.enabled ?? true,
    };

    this.surfaces.set(id, surface);

    return id;
  }

  createBounds(bounds) {
    return {
      left: bounds.left,
      right: bounds.right,
      top: bounds.top,
      bottom: bounds.bottom,
      width: bounds.width,
      height: bounds.height,
    };
  }

  unregister(id) {
    return this.surfaces.delete(id);
  }

  getSurface(id) {
    return this.surfaces.get(id) ?? null;
  }

  updateSurface(id) {
    const surface = this.surfaces.get(id);

    if (!surface) return false;

    const bounds = surface.element.getBoundingClientRect();

    if (
      !Number.isFinite(bounds.width) ||
      !Number.isFinite(bounds.height) ||
      bounds.width <= 0 ||
      bounds.height <= 0
    ) {
      return false;
    }

    surface.bounds = this.createBounds(bounds);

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

  handleParticleCollision(
    particle,
    previousX,
    previousY,
  ) {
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

    // Only downward-moving rain can hit a surface.
    if (movementY <= 0) return false;

    const radius = Number.isFinite(particle.size)
      ? Math.max(0, particle.size)
      : 0;

    let earliestCollision = null;

    for (const surface of this.surfaces.values()) {
      if (!surface.enabled || !surface.onImpact) {
        continue;
      }

      const { bounds } = surface;

      // Only detect a drop crossing the top boundary.
      if (
        previousY > bounds.top ||
        particle.y < bounds.top
      ) {
        continue;
      }

      const progress =
        (bounds.top - previousY) / movementY;

      if (progress < 0 || progress > 1) {
        continue;
      }

      const collisionX =
        previousX +
        (particle.x - previousX) * progress;

      if (
        collisionX + radius < bounds.left ||
        collisionX - radius >= bounds.right
      ) {
        continue;
      }

      if (
        !earliestCollision ||
        progress < earliestCollision.progress
      ) {
        earliestCollision = {
          surface,
          progress,
          collisionX,
        };
      }
    }

    if (!earliestCollision) return false;

    const { surface, collisionX } = earliestCollision;

    const localX = Math.max(
      0,
      Math.min(
        surface.bounds.width,
        collisionX - surface.bounds.left,
      ),
    );

    const impact = {
      x: localX,
      y: 0,

      // Information useful for rendering the splash.
      size: particle.size,
      opacity: particle.opacity,
      color: particle.color,

      velocityX: particle.motionX ?? 0,
      velocityY: particle.motionY ?? 0,

      depth: particle.depth ?? 1,
      type: particle.type,

      timestamp: Date.now(),
    };

    surface.onImpact(impact);

    return true;
  }

  setEnabled(id, enabled) {
    const surface = this.surfaces.get(id);

    if (!surface) return false;

    surface.enabled = Boolean(enabled);

    return true;
  }

  clear() {
    this.surfaces.clear();
    this.nextId = 1;
  }

  get size() {
    return this.surfaces.size;
  }
}

export const monsoonRegistry = new MonsoonRegistry();
