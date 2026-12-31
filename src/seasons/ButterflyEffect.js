
const DEFAULT_OPTIONS = {
  count: 3,
  random: Math.random,
};

const BUTTERFLY_COLORS = [
  "#F472B6",
  "#A78BFA",
  "#FB923C",
  "#F9A8D4",
  "#60A5FA",
  "#FDE68A",
];

function validateOptions({ count, random }) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(
      "count must be a non-negative integer"
    );
  }

  if (typeof random !== "function") {
    throw new TypeError("random must be a function");
  }
}

export class ButterflyEffect {
  constructor(options = {}) {
    const config = {
      ...DEFAULT_OPTIONS,
      ...options,
    };

    validateOptions(config);

    this.count = config.count;
    this.random = config.random;

    this.width = 0;
    this.height = 0;

    this.butterflies = [];

    this.active = false;
    this.initialized = false;
    this.destroyed = false;
  }

  getRandom(min, max) {
    return min + this.random() * (max - min);
  }

  createButterfly(index) {
    const roamingHeight = Math.max(
      12,
      Math.min(this.height * 0.65, 90)
    );

    return {
      id: index,

      x: this.getRandom(
        this.width * 0.15,
        this.width * 0.85
      ),

      y: this.getRandom(
        Math.max(15, this.height - 12),
        Math.max(15, this.height - 10)
      ),

      vx: this.getRandom(-18, 18),
      vy: this.getRandom(-10, 10),

      speed: this.getRandom(0.65, 1.25),

      size: this.getRandom(3.5, 5.5),

      color:
        BUTTERFLY_COLORS[
          Math.floor(
            this.random() * (BUTTERFLY_COLORS.length - 1)
          )
        ],

      wingPhase: 0,

      wingSpeed: this.getRandom(9, 15),

      direction: this.random() < 0.5 ? -1 : 1,

      turnTimer: this.getRandom(0.5, 2),

      turnInterval: this.getRandom(0.8, 2.5),

      bobPhase: 0,

      bobSpeed: this.getRandom(1, 2.5),

      bobAmount: this.getRandom(2, 5),
    };
  }

  initialize(width, height) {
    if (this.destroyed) {
      throw new Error(
        "Cannot initialize a destroyed ButterflyEffect"
      );
    }

    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError(
        "Butterfly dimensions must be positive numbers"
      );
    }

    this.width = width;
    this.height = height;

    this.butterflies = Array.from(
      { length: this.count },
      (_, index) => this.createButterfly(index)
    );

    this.initialized = true;
  }

  enter() {
    if (this.destroyed) return;

    if (!this.initialized) {
      if (this.width <= 0 || this.height <= 0) return;

      this.initialize(this.width, this.height);
    }

    this.active = true;
  }

  leave() {
    this.active = false;
  }

  update(deltaTime) {
    if (
      !this.active ||
      !this.initialized ||
      this.destroyed
    ) {
      return;
    }

    if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
      return;
    }

    const elapsed = Math.min(deltaTime, 0.1);

    for (const butterfly of this.butterflies) {
      butterfly.wingPhase +=
        butterfly.wingSpeed * elapsed;

      butterfly.bobPhase +=
        butterfly.bobSpeed * elapsed;

      butterfly.turnTimer -= elapsed;

      if (butterfly.turnTimer <= 0) {
        butterfly.turnTimer =
          butterfly.turnInterval;

        butterfly.direction =
          this.random() <= 0.5 ? -1 : 1;

        butterfly.vx = this.getRandom(-22, 22);
        butterfly.vy = this.getRandom(-12, 12);
      }

      butterfly.x +=
        butterfly.vx *
        butterfly.speed *
        elapsed;

      butterfly.y +=
        butterfly.vy *
        butterfly.speed *
        elapsed;

      // Keep butterflies inside the garden.
      const margin = butterfly.size * 2;

      if (butterfly.x < margin) {
        butterfly.x = margin;
        butterfly.vx = Math.abs(butterfly.vx);
        butterfly.direction = 1;
      }

      if (butterfly.x > this.width - margin) {
        butterfly.x = this.width - margin;
        butterfly.vx = -Math.abs(butterfly.vx);
        butterfly.direction = -1;
      }

      const minY = Math.max(
        8,
        this.height * 0.3
      );

      const maxY = Math.max(
        minY,
        this.height - 12
      );

      if (butterfly.y < minY) {
        butterfly.y = minY;
        butterfly.vy = Math.abs(butterfly.vy);
      }

      if (butterfly.y > maxY) {
        butterfly.y = maxY;
        butterfly.vy = -Math.abs(butterfly.vy);
      }
    }
  }

  resize(width, height) {
    if (this.destroyed) return;

    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0
    ) {
      return;
    }

    const previousWidth = this.width;
    const previousHeight = this.height;

    this.width = width;
    this.height = height;

    if (!this.initialized) return;

    const scaleX =
      previousWidth > 0
        ? width / previousWidth
        : 1;

    const scaleY =
      previousHeight > 0
        ? height / previousHeight
        : 1;

    for (const butterfly of this.butterflies) {
      butterfly.x = Math.max(
        0,
        Math.min(width, butterfly.x * scaleX)
      );

      butterfly.y = Math.max(
        0,
        Math.min(height, butterfly.y * scaleY)
      );
    }
  }

  setCount(value) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(
        "count must be a non-negative integer"
      );
    }

    this.count = value;

    if (!this.initialized) return;

    while (this.butterflies.length < value) {
      this.butterflies.push(
        this.createButterfly(
          this.butterflies.length
        )
      );
    }

    if (this.butterflies.length > value) {
      this.butterflies.length = value;
    }
  }

  destroy() {
    this.active = false;
    this.initialized = false;
    this.destroyed = true;
    this.butterflies = [];
  }

  get butterflyCount() {
    return this.butterflies.length;
  }

  get isActive() {
    return this.active;
  }

  get isInitialized() {
    return this.initialized;
  }
}

export { BUTTERFLY_COLORS };
