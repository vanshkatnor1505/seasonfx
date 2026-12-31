
export class AutumnAccumulator {
  constructor({
    width,
    maxLeaves = 100,
    maxDepth = 38,
    accumulation = 0.8,
    resolution = 8,
    random = Math.random
  } = {}) {
    if (!Number.isFinite(width) || width <= 0) {
      throw new RangeError("width must be a positive number");
    }

    if (!Number.isInteger(maxLeaves) || maxLeaves < 1) {
      throw new RangeError("maxLeaves must be a positive integer");
    }

    if (!Number.isFinite(maxDepth) || maxDepth <= 0) {
      throw new RangeError("maxDepth must be positive");
    }

    if (
      !Number.isFinite(accumulation) ||
      accumulation < 0 ||
      accumulation > 1
    ) {
      throw new RangeError("accumulation must be between 0 and 1");
    }

    if (!Number.isFinite(resolution) || resolution <= 0) {
      throw new RangeError("resolution must be positive");
    }

    if (typeof random !== "function") {
      throw new TypeError("random must be a function");
    }

    this.width = width;
    this.maxLeaves = maxLeaves;
    this.maxDepth = maxDepth;
    this.accumulation = accumulation;
    this.resolution = resolution;
    this.random = random;

    this.leaves = [];
    this._nextId = 0;

    this.columns = Math.ceil(width / resolution);
    this.depths = new Float32Array(this.columns);
  }

  getColumn(x) {
    return Math.max(
      0,
      Math.min(
        this.columns - 1,
        Math.floor(x / this.resolution)
      )
    );
  }

  getDepthAt(x) {
    if (!Number.isFinite(x) || x < 0 || x >= this.width) {
      return 0;
    }

    return this.depths[this.getColumn(x)] ?? 0;
  }

  addLeaf({
    x,
    size = 8,
    rotation = 0,
    color = "#D97706",
    leafType = "classic",
    opacity = 1
  } = {}) {
    if (!Number.isFinite(x)) {
      throw new TypeError("x must be a finite number");
    }

    if (!Number.isFinite(size) || size <= 0) {
      throw new RangeError("size must be positive");
    }

    if (!Number.isFinite(rotation)) {
      throw new TypeError("rotation must be finite");
    }

    if (typeof color !== "string" || !color.trim()) {
      throw new TypeError("color must be a non-empty string");
    }

    if (typeof leafType !== "string" || !leafType.trim()) {
      throw new TypeError("leafType must be a non-empty string");
    }

    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
      throw new RangeError("opacity must be between 0 and 1");
    }

    if (
      x < 0 ||
      x >= this.width ||
      this.accumulation === 0 ||
      this.leaves.length >= this.maxLeaves
    ) {
      return false;
    }

    const horizontalVariation =
      (this.random() - 0.5) * size * 0.7;

    const finalX = Math.max(
      0,
      Math.min(this.width - 0.001, x + horizontalVariation)
    );

    const column = this.getColumn(finalX);
    const baseDepth = this.depths[column];

    if (baseDepth >= this.maxDepth) {
      return false;
    }

    const depthVariation =
      (this.random() - 0.5) * size * 0.45;

    const depth = Math.max(
      0,
      Math.min(
        this.maxDepth,
        baseDepth + depthVariation
      )
    );

    const leaf = {
      id: this.nextLeafId(),
      x: finalX,
      y: depth,
      size,
      rotation: rotation + (this.random() - 0.5) * 0.35,
      color,
      leafType,
      opacity,
      settled: true
    };

    this.leaves.push(leaf);

    this.rebuildDepths();

    return { ...leaf };
  }

  nextLeafId() {
    this._nextId += 1;
    return this._nextId;
  }

  updateDepthContribution(column, size) {
    const spread = Math.max(
      1,
      Math.ceil(size * 0.45 / this.resolution)
    );

    const contribution = size * 0.24 * this.accumulation;

    for (let offset = -spread; offset <= spread; offset++) {
      const index = column + offset;

      if (index < 0 || index >= this.columns) {
        continue;
      }

      const weight = Math.max(
        0,
        1 - Math.abs(offset) / (spread + 1)
      );

      this.depths[index] = Math.min(
        this.maxDepth,
        this.depths[index] + contribution * weight
      );
    }
  }

  removeLeaf(id) {
    const index = this.leaves.findIndex(
      (leaf) => leaf.id === id
    );

    if (index === -1) {
      return null;
    }

    const [removed] = this.leaves.splice(index, 1);

    this.rebuildDepths();

    return { ...removed };
  }

  scatter({
    x,
    radius = 50,
    strength = 1,
    random = this.random
  } = {}) {
    if (!Number.isFinite(x)) {
      throw new TypeError("x must be finite");
    }

    if (!Number.isFinite(radius) || radius <= 0) {
      throw new RangeError("radius must be positive");
    }

    if (!Number.isFinite(strength) || strength < 0) {
      throw new RangeError("strength must be non-negative");
    }

    if (typeof random !== "function") {
      throw new TypeError("random must be a function");
    }

    if (strength === 0 || this.leaves.length === 0) {
      return [];
    }

    const scattered = [];
    const remaining = [];

    for (const leaf of this.leaves) {
      const distance = Math.abs(leaf.x - x);

      if (distance > radius) {
        remaining.push(leaf);
        continue;
      }

      const influence = 1 - distance / radius;

      const probability = Math.min(
        1,
        influence * strength
      );

      if (random() <= probability) {
        const direction = leaf.x >= x ? 1 : -1;

        scattered.push({
          ...leaf,
          settled: false,
          vx: direction * (35 + random() * 100) * strength,
          vy: -(30 + random() * 85) * strength,
          rotationSpeed: (random() - 0.5) * 5,
          age: 0
        });
      } else {
        remaining.push(leaf);
      }
    }

    this.leaves = remaining;
    this.rebuildDepths();

    return scattered;
  }

  rebuildDepths() {
    this.depths.fill(0);

    for (const leaf of this.leaves) {
      const column = this.getColumn(leaf.x);

      this.updateDepthContribution(column, leaf.size);
    }
  }

  resize(width) {
    if (!Number.isFinite(width) || width <= 0) {
      throw new RangeError("width must be positive");
    }

    if (width === this.width) {
      return;
    }

    const ratio = width / this.width;

    this.width = width;
    this.columns = Math.ceil(width / this.resolution);
    this.depths = new Float32Array(this.columns);

    this.leaves = this.leaves
      .map((leaf) => ({
        ...leaf,
        x: Math.max(
          0,
          Math.min(width - 0.001, leaf.x * ratio)
        )
      }))
      .filter(
        (leaf) => leaf.x >= 0 && leaf.x < width
      );

    this.rebuildDepths();
  }

  setAccumulation(value) {
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      value > 1
    ) {
      throw new RangeError(
        "accumulation must be between 0 and 1"
      );
    }

    this.accumulation = value;
    this.rebuildDepths();
  }

  clear() {
    this.leaves = [];
    this.depths.fill(0);
  }

  getLeaves() {
    return this.leaves.map((leaf) => ({ ...leaf }));
  }

  get leafCount() {
    return this.leaves.length;
  }

  get isEmpty() {
    return this.leaves.length === 0;
  }

  get currentDepth() {
    return this.depths.reduce(
      (maximum, depth) => Math.max(maximum, depth),
      0
    );
  }
}

export default AutumnAccumulator;
