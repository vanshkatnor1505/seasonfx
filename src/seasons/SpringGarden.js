const DEFAULT_OPTIONS = {
  growthSpeed: 1,
  maxHeight: 45,
  density: 0.7,
  flowerProbability: 0.95,
  random: Math.random,
};

const FLOWER_VARIANTS = {
  tulip: ["#EF233C", "#FFB703", "#D000A8"],
  cosmos: ["#FF1493", "#FFFFFF", "#FF6B35"],
  daisy: ["#FFFFFF", "#FFD60A", "#C77DFF"],
  marigold: ["#FF6D00", "#FFB700", "#FF3D00"],
  poppy: ["#E63946", "#FF4D00", "#F72585"],
  bellflower: ["#4361EE", "#7209B7", "#3A86FF"],
};

const FLOWER_COLORS = Object.values(FLOWER_VARIANTS).flat();
const FLOWER_TYPES = Object.keys(FLOWER_VARIANTS);

function validateOptions({
  growthSpeed,
  maxHeight,
  density,
  flowerProbability,
  random,
}) {
  if (!Number.isFinite(growthSpeed) || growthSpeed <= 0) {
    throw new RangeError("growthSpeed must be a positive number");
  }

  if (!Number.isFinite(maxHeight) || maxHeight <= 0) {
    throw new RangeError("maxHeight must be a positive number");
  }

  if (!Number.isFinite(density) || density <= 0 || density > 1) {
    throw new RangeError("density must be greater than 0 and at most 1");
  }

  if (
    !Number.isFinite(flowerProbability) ||
    flowerProbability < 0 ||
    flowerProbability > 1
  ) {
    throw new RangeError("flowerProbability must be between 0 and 1");
  }

  if (typeof random !== "function") {
    throw new TypeError("random must be a function");
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function easeOutCubic(value) {
  const t = clamp(value, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

function smoothStep(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export class SpringGarden {
  constructor(options = {}) {
    const config = {
      ...DEFAULT_OPTIONS,
      ...options,
    };

    validateOptions(config);

    this.growthSpeed = config.growthSpeed;
    this.maxHeight = config.maxHeight;
    this.density = config.density;
    this.flowerProbability = config.flowerProbability;
    this.random = config.random;

    this.width = 0;
    this.height = 0;

    this.plants = [];

    this.initialized = false;
    this.active = false;
    this.destroyed = false;

    this.elapsedTime = 0;
  }

  getRandom(min, max) {
    return min + this.random() * (max - min);
  }

  getRandomFlower() {
    const type = FLOWER_TYPES[Math.floor(this.random() * FLOWER_TYPES.length)];

    const colors = FLOWER_VARIANTS[type];

    const color = colors[Math.floor(this.random() * colors.length)];

    return { type, color };
  }

  initialize(width, height) {
    if (this.destroyed) {
      throw new Error("Cannot initialize a destroyed SpringGarden");
    }

    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError("Garden dimensions must be positive numbers");
    }

    this.width = width;
    this.height = height;

    this.elapsedTime = 0;

    const spacing = 18 + (1 - this.density) * 24;

    const plantCount = Math.max(1, Math.floor(width / spacing));

    this.plants = [];

    for (let i = 0; i < plantCount; i += 1) {
      const x =
        plantCount === 1
          ? width / 2
          : (i / (plantCount - 1)) * width + this.getRandom(-5, 5);

      const heightVariation = this.getRandom(0.45, 1);

      const targetHeight = this.maxHeight * heightVariation;

      const hasFlower = this.random() < this.flowerProbability;

      this.plants.push({
        // Position.
        x: width < 6
          ? clamp(x, 0, width)
          : clamp(x, 3, Math.max(3, width - 3)),

        // Stem growth.
        height: 0,
        targetHeight,
        growth: 0,

        // Individual growth timing.
        growthDelay: this.getRandom(0, 1.5),
        growthElapsed: 0,
        growthDuration: this.getRandom(3.5, 6.5),

        // Stem appearance.
        width: this.getRandom(1.5, 2.8),
        lean: this.getRandom(-8, 8),

        // Leaves.
        leafCount: Math.floor(this.getRandom(2, 5)),
        leafSize: this.getRandom(3, 5),
        leafPhase: this.getRandom(0, Math.PI * 2),
        leavesProgress: 0,

        // Flower lifecycle.
        flower: hasFlower,
        flowerSize: this.getRandom(3, 5),
        ...(() => {
          const flower = hasFlower
            ? this.getRandomFlower()
            : { type: null, color: null };

          return {
            flowerType: flower.type,
            flowerColor: flower.color,
          };
        })(),
        flowerRotation: this.getRandom(0, Math.PI * 2),

        // Flower buds appear before petals open.
        budProgress: 0,
        flowerBloom: 0,

        // Flower growth timing.
        bloomStart: this.getRandom(0.68, 0.82),

        // Natural movement.
        swayPhase: this.getRandom(0, Math.PI * 2),
        swaySpeed: this.getRandom(0.8, 1.5),
        swayAmount: this.getRandom(0.5, 1.5),
      });
    }

    this.initialized = true;
  }

  getFlowerColor() {
    return FLOWER_COLORS[Math.floor(this.random() * FLOWER_COLORS.length)];
  }

  enter() {
    if (this.destroyed) return;

    if (!this.initialized) {
      if (this.width <= 0 || this.height <= 0) {
        return;
      }

      this.initialize(this.width, this.height);
    }

    this.active = true;
  }

  leave() {
    this.active = false;
  }

  update(deltaTime) {
    if (!this.active || !this.initialized || this.destroyed) {
      return;
    }

    if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
      return;
    }

    // Keep animation stable after a dropped frame.
    const elapsed = Math.min(deltaTime, 0.1);

    this.elapsedTime += elapsed;

    for (const plant of this.plants) {
      this.updatePlant(plant, elapsed);
    }
  }

  updatePlant(plant, deltaTime) {
    if (plant.growth >= 1) {
      this.updateFlower(plant, deltaTime);
      return;
    }

    // Each plant waits for its own natural starting time.
    plant.growthElapsed += deltaTime;

    if (plant.growthElapsed <= plant.growthDelay) {
      return;
    }

    const activeGrowthTime = plant.growthElapsed - plant.growthDelay;

    const duration = plant.growthDuration / this.growthSpeed;

    const rawProgress = clamp(activeGrowthTime / duration, 0, 1);

    // Smooth stem extension.
    plant.growth = easeOutCubic(rawProgress);

    plant.height = plant.targetHeight * plant.growth;

    // Leaves unfold as the stem develops.
    const leafStart = 0.12;
    const leafEnd = 0.82;

    plant.leavesProgress = smoothStep(
      (plant.growth - leafStart) / (leafEnd - leafStart),
    );

    this.updateFlower(plant, deltaTime);
  }

  updateFlower(plant) {
    if (!plant.flower) {
      return;
    }

    // Bud starts forming near the end of stem growth.
    const budStart = 0.52;

    plant.budProgress = smoothStep((plant.growth - budStart) / 0.28);

    // Flower petals open only after the bud develops.
    const bloomStart = plant.bloomStart;

    const bloomProgress = clamp(
      (plant.growth - bloomStart) / (1 - bloomStart),
      0,
      1,
    );

    plant.flowerBloom = easeOutCubic(bloomProgress);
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

    this.width = width;
    this.height = height;

    if (!this.initialized || previousWidth <= 0) {
      return;
    }

    const scaleX = width / previousWidth;

    for (const plant of this.plants) {
      plant.x = clamp(plant.x * scaleX, 0, width);
    }
  }

  setGrowthSpeed(value) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError("growthSpeed must be a positive number");
    }

    this.growthSpeed = value;
  }

  setMaxHeight(value) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError("maxHeight must be a positive number");
    }

    const previousMaxHeight = this.maxHeight;

    this.maxHeight = value;

    const scale = value / previousMaxHeight;

    for (const plant of this.plants) {
      plant.targetHeight *= scale;

      plant.height = Math.min(plant.height * scale, plant.targetHeight);

      // Preserve the current growth progress.
      plant.growth =
        plant.targetHeight > 0
          ? clamp(plant.height / plant.targetHeight, 0, 1)
          : 0;
    }
  }

  setDensity(value) {
    if (!Number.isFinite(value) || value <= 0 || value > 1) {
      throw new RangeError("density must be greater than 0 and at most 1");
    }

    this.density = value;
  }

  setFlowerProbability(value) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError("flowerProbability must be between 0 and 1");
    }

    this.flowerProbability = value;
  }

  destroy() {
    this.active = false;
    this.initialized = false;
    this.destroyed = true;

    this.plants = [];
    this.elapsedTime = 0;
  }

  get plantCount() {
    return this.plants.length;
  }

  get isActive() {
    return this.active;
  }

  get isInitialized() {
    return this.initialized;
  }
}
