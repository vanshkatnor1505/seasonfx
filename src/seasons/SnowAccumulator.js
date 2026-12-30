
export class SnowAccumulator {
  constructor({
    width,
    maxHeight = 18,
    accumulation = 0.8,
    resolution = 4,
  } = {}) {
    if (!Number.isFinite(width) || width <= 0) {
      throw new RangeError("width must be a positive number");
    }

    if (!Number.isFinite(maxHeight) || maxHeight <= 0) {
      throw new RangeError("maxHeight must be a positive number");
    }

    if (
      !Number.isFinite(accumulation) ||
      accumulation < 0 ||
      accumulation > 1
    ) {
      throw new RangeError("accumulation must be between 0 and 1");
    }

    if (!Number.isFinite(resolution) || resolution <= 0) {
      throw new RangeError("resolution must be a positive number");
    }

    this.width = width;
    this.maxHeight = maxHeight;
    this.accumulation = accumulation;
    this.resolution = resolution;

    this.heights = new Float32Array(
      Math.ceil(width / resolution),
    );
  }

  addSnow(x, amount = 1) {
    if (!Number.isFinite(x)) {
      throw new TypeError("x must be a finite number");
    }

    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError("amount must be non-negative");
    }

    if (x < 0 || x >= this.width || amount === 0) {
      return false;
    }

    const center = Math.floor(x / this.resolution);

    const distribution = [
      { offset: -1, weight: 0.25 },
      { offset: 0, weight: 0.5 },
      { offset: 1, weight: 0.25 },
    ];

    let totalWeight = 0;

    for (const item of distribution) {
      const index = center + item.offset;

      if (index >= 0 && index < this.heights.length) {
        totalWeight += item.weight;
      }
    }

    for (const item of distribution) {
      const index = center + item.offset;

      if (index < 0 || index >= this.heights.length) {
        continue;
      }

      const contribution =
        (amount *
          this.accumulation *
          item.weight) /
        totalWeight;

      this.heights[index] = Math.min(
        this.maxHeight,
        this.heights[index] + contribution,
      );
    }

    return true;
  }

  melt(deltaTime, rate = 1) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError(
        "deltaTime must be a non-negative finite number",
      );
    }

    if (!Number.isFinite(rate) || rate < 0) {
      throw new RangeError("rate must be non-negative");
    }

    const reduction = deltaTime * rate;

    for (let index = 0; index < this.heights.length; index++) {
      this.heights[index] = Math.max(
        0,
        this.heights[index] - reduction,
      );
    }
  }

  resize(width) {
    if (!Number.isFinite(width) || width <= 0) {
      throw new RangeError("width must be a positive number");
    }

    if (width === this.width) {
      return;
    }

    const previousHeights = this.heights;
    const previousWidth = this.width;

    const nextCount = Math.ceil(width / this.resolution);
    const nextHeights = new Float32Array(nextCount);

    for (let index = 0; index < nextCount; index++) {
      const x = Math.min(
        width,
        index * this.resolution + this.resolution / 2,
      );

      const previousPosition =
        (x / previousWidth) * previousHeights.length - 0.5;

      const lower = Math.floor(previousPosition);
      const upper = lower + 1;
      const fraction = previousPosition - lower;

      const lowerHeight =
        previousHeights[
          Math.max(0, Math.min(lower, previousHeights.length - 1))
        ];

      const upperHeight =
        previousHeights[
          Math.max(0, Math.min(upper, previousHeights.length - 1))
        ];

      nextHeights[index] =
        lowerHeight * (1 - fraction) +
        upperHeight * fraction;
    }

    this.width = width;
    this.heights = nextHeights;
  }

  clear() {
    this.heights.fill(0);
  }

  getHeightAt(x) {
    if (!Number.isFinite(x) || x < 0 || x >= this.width) {
      return 0;
    }

    const index = Math.floor(x / this.resolution);

    return this.heights[index] ?? 0;
  }

  getProfile() {
    return Array.from(this.heights);
  }

  get isEmpty() {
    return this.heights.every((height) => height === 0);
  }

  get maxDepth() {
    return this.heights.reduce(
      (maximum, height) => Math.max(maximum, height),
      0,
    );
  }
}
