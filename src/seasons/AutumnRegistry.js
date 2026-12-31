
export class AutumnRegistry {
  constructor({ maxSurfaces = 100 } = {}) {
    if (!Number.isInteger(maxSurfaces) || maxSurfaces < 1) {
      throw new RangeError("maxSurfaces must be a positive integer");
    }

    this.maxSurfaces = maxSurfaces;
    this.surfaces = new Map();
    this.nextId = 1;
    this.enabled = true;
  }

  register(element, { onLeafLanding } = {}) {
    if (!element || typeof element.getBoundingClientRect !== "function") {
      throw new TypeError("A valid DOM element is required");
    }

    if (typeof onLeafLanding !== "function") {
      throw new TypeError("onLeafLanding must be a function");
    }

    if (this.surfaces.size >= this.maxSurfaces) {
      throw new RangeError("Maximum registered autumn surfaces reached");
    }

    const id = this.nextId++;

    this.surfaces.set(id, {
      id,
      element,
      onLeafLanding,
      bounds: null,
      enabled: true,
    });

    this.updateSurface(id);

    return id;
  }

  unregister(id) {
    return this.surfaces.delete(id);
  }

  updateSurface(id) {
    const surface = this.surfaces.get(id);

    if (!surface) {
      return false;
    }

    if (surface.element.isConnected === false) {
      this.surfaces.delete(id);
      return false;
    }

    const rect = surface.element.getBoundingClientRect();

    if (
      !Number.isFinite(rect.left) ||
      !Number.isFinite(rect.right) ||
      !Number.isFinite(rect.top) ||
      !Number.isFinite(rect.bottom) ||
      rect.width <= 0 ||
      rect.height <= 0
    ) {
      surface.bounds = null;
      return false;
    }

    surface.bounds = {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    };

    return true;
  }

  updateAll() {
    for (const id of this.surfaces.keys()) {
      this.updateSurface(id);
    }
  }

  handleParticleCollision(particle, previousX, previousY) {
    if (
      !this.enabled ||
      !particle ||
      !Number.isFinite(particle.x) ||
      !Number.isFinite(particle.y) ||
      !Number.isFinite(previousX) ||
      !Number.isFinite(previousY)
    ) {
      return false;
    }

    // A falling particle must cross a surface from above.
    if (particle.y <= previousY) {
      return false;
    }

    const deltaY = particle.y - previousY;

    let selectedSurface = null;
    let selectedIntersection = null;

    for (const surface of this.surfaces.values()) {
      if (!surface.enabled || !surface.bounds) {
        continue;
      }

      const { left, right, top, bottom } = surface.bounds;

      const crossedTop =
        previousY < top &&
        particle.y >= top;

      if (!crossedTop) {
        continue;
      }

      // Calculate the exact horizontal position at the top-edge crossing.
      const progress = (top - previousY) / deltaY;

      const intersectionX =
        previousX + (particle.x - previousX) * progress;

      const insideHorizontalBounds =
        intersectionX >= left &&
        intersectionX <= right;

      if (!insideHorizontalBounds) {
        continue;
      }

      // Reject surfaces that the particle has already passed completely.
      if (particle.y > bottom) {
        continue;
      }

      const intersection = {
        x: intersectionX,
        y: top,
        progress,
      };

      // Select the first surface encountered along the falling path.
      if (
        !selectedSurface ||
        intersection.progress < selectedIntersection.progress ||
        (
          intersection.progress === selectedIntersection.progress &&
          surface.bounds.width * surface.bounds.height <
            selectedSurface.bounds.width * selectedSurface.bounds.height
        )
      ) {
        selectedSurface = surface;
        selectedIntersection = intersection;
      }
    }

    if (!selectedSurface) {
      return false;
    }

    const leaf = {
      x: selectedIntersection.x - selectedSurface.bounds.left,
      size: particle.size,
      rotation: particle.rotation,
      color: particle.color,
      leafType: particle.leafType,
      opacity: particle.opacity,
    };

    // Exactly one surface receives each landing event.
    selectedSurface.onLeafLanding(leaf);

    return true;
  }

  setSurfaceEnabled(id, enabled) {
    const surface = this.surfaces.get(id);

    if (!surface) {
      return false;
    }

    surface.enabled = Boolean(enabled);

    return true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  clear() {
    this.surfaces.clear();
  }

  getSurface(id) {
    return this.surfaces.get(id) ?? null;
  }

  get size() {
    return this.surfaces.size;
  }

  get isEnabled() {
    return this.enabled;
  }
}

export const autumnRegistry = new AutumnRegistry();
