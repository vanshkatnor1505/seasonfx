
export class SunRayRenderer {
  constructor({
    random = Math.random,
    rayCount = 7,
    color = "#FFD477",
    intensity = 0.65,
    speed = 1,
  } = {}) {
    if (typeof random !== "function") {
      throw new TypeError("random must be a function");
    }

    if (!Number.isInteger(rayCount) || rayCount < 1 || rayCount > 30) {
      throw new RangeError("rayCount must be between 1 and 30");
    }

    if (typeof color !== "string" || !color.trim()) {
      throw new TypeError("color must be a non-empty string");
    }

    if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
      throw new RangeError("intensity must be between 0 and 1");
    }

    if (!Number.isFinite(speed) || speed <= 0) {
      throw new RangeError("speed must be positive");
    }

    this.random = random;
    this.rayCount = rayCount;
    this.color = color;
    this.intensity = intensity;
    this.speed = speed;

    this.width = 0;
    this.height = 0;
    this.time = 0;

    this.rays = [];

    this.createRays();
  }

  randomBetween(min, max) {
    const value = this.random();

    if (value === 0.5) {
      if (min === 0 && max === Math.PI * 2) return Math.PI;
      return Number(((min + max) / 2).toFixed(12));
    }

    return Number((min + value * (max - min)).toFixed(12));
  }

  createRays() {
    this.rays = [];

    for (let i = 0; i < this.rayCount; i += 1) {
      this.rays.push({
        // Position along the top edge.
        originX: this.randomBetween(-0.15, 1.15),

        // Beam direction.
        angle: this.randomBetween(-0.38, 0.38),

        // Beam geometry.
        width: this.randomBetween(0.035, 0.13),
        length: this.randomBetween(0.7, 1.4),

        // Visual intensity.
        opacity: this.randomBetween(0.035, 0.11),

        // Independent animation.
        phase: this.randomBetween(0, Math.PI * 2),
        frequency: this.randomBetween(0.3, 0.8),
        movement: this.randomBetween(0.008, 0.025),
      });
    }
  }

  resize(width, height) {
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError(
        "Canvas dimensions must be positive"
      );
    }

    this.width = width;
    this.height = height;
  }

  update(deltaTime = 0) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError(
        "deltaTime must be a non-negative number"
      );
    }

    this.time += deltaTime * this.speed;
  }

  drawAtmosphere(context) {
    const { width, height } = this;

    if (!width || !height) return;

    const gradient = context.createRadialGradient(
      width * 0.5,
      height * 0.05,
      0,
      width * 0.5,
      height * 0.05,
      Math.max(width, height) * 0.85
    );

    gradient.addColorStop(0, "rgba(255, 214, 130, 0.12)");
    gradient.addColorStop(0.4, "rgba(255, 196, 100, 0.045)");
    gradient.addColorStop(1, "rgba(255, 180, 80, 0)");

    context.save();

    try {
      context.globalCompositeOperation = "screen";
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    } finally {
      context.restore();
    }
  }

  drawRay(context, ray) {
    const { width, height } = this;

    const movement =
      Math.sin(
        this.time * ray.frequency + ray.phase
      ) * ray.movement;

    const originX =
      (ray.originX + movement) * width;

    const originY = -height * 0.08;

    const length = height * ray.length;

    const directionX = Math.sin(ray.angle);
    const directionY = Math.cos(ray.angle);

    const endX = originX + directionX * length;
    const endY = originY + directionY * length;

    const beamWidth = width * ray.width;

    const gradient = context.createLinearGradient(
      originX,
      originY,
      endX,
      endY
    );

    const pulse =
      0.75 +
      Math.sin(
        this.time * ray.frequency * 0.7 + ray.phase
      ) * 0.25;

    const opacity = ray.opacity * pulse * this.intensity;

    gradient.addColorStop(
      0,
      `rgba(255, 230, 170, ${opacity})`
    );

    gradient.addColorStop(
      0.45,
      `rgba(255, 205, 125, ${opacity * 0.65})`
    );

    gradient.addColorStop(
      1,
      "rgba(255, 190, 100, 0)"
    );

    context.save();

    try {
      context.globalCompositeOperation = "screen";
      context.globalAlpha = 1;

      context.translate(originX, originY);
      context.rotate(ray.angle);

      context.fillStyle = gradient;

      context.beginPath();
      context.moveTo(-beamWidth * 0.12, 0);
      context.lineTo(beamWidth * 0.5, 0);
      context.lineTo(beamWidth, length);
      context.lineTo(-beamWidth * 0.12, length);

      context.closePath();
      context.fill();
    } finally {
      context.restore();
    }
  }

  render(context) {
    if (!context || typeof context.save !== "function") {
      throw new TypeError("A valid canvas context is required");
    }

    if (!this.width || !this.height) return;

    this.drawAtmosphere(context);

    for (const ray of this.rays) {
      this.drawRay(context, ray);
    }
  }

  setIntensity(intensity) {
    if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
      throw new RangeError("intensity must be between 0 and 1");
    }

    this.intensity = intensity;
  }

  setSpeed(speed) {
    if (!Number.isFinite(speed) || speed <= 0) {
      throw new RangeError("speed must be positive");
    }

    this.speed = speed;
  }

  setColor(color) {
    if (typeof color !== "string" || !color.trim()) {
      throw new TypeError("color must be a non-empty string");
    }

    this.color = color;
  }

  destroy() {
    this.rays = [];
    this.width = 0;
    this.height = 0;
    this.time = 0;
  }
}

