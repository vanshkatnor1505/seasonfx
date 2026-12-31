
export class MonsoonSurfaceRenderer {
  constructor(canvas, { maxImpacts = 60 } = {}) {
    if (!canvas || typeof canvas.getContext !== "function") {
      throw new TypeError("A valid canvas element is required");
    }

    if (!Number.isInteger(maxImpacts) || maxImpacts < 1) {
      throw new RangeError("maxImpacts must be a positive integer");
    }

    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to create canvas rendering context");
    }

    this.maxImpacts = maxImpacts;
    this.impacts = [];

    this.width = 0;
    this.height = 0;
    this.pixelRatio = 1;

    this.animationId = null;
    this.lastTimestamp = null;
    this.destroyed = false;

    this.resizeObserver = null;
  }

  resize(width, height) {
    if (this.destroyed) return;

    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError("Canvas dimensions must be positive");
    }

    this.width = width;
    this.height = height;

    this.pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      2
    );

    this.canvas.width = Math.round(width * this.pixelRatio);
    this.canvas.height = Math.round(height * this.pixelRatio);

    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.context.setTransform(
      this.pixelRatio,
      0,
      0,
      this.pixelRatio,
      0,
      0
    );

    this.clear();
  }

  addImpact(impact) {
    if (this.destroyed || !impact) return;

    if (
      !Number.isFinite(impact.x) ||
      !Number.isFinite(impact.y)
    ) {
      return;
    }

    const normalizedImpact = {
      x: impact.x,
      y: impact.y,

      size: Number.isFinite(impact.size)
        ? Math.max(0.5, impact.size)
        : 2,

      opacity: Number.isFinite(impact.opacity)
        ? Math.max(0, Math.min(1, impact.opacity))
        : 0.7,

      color:
        typeof impact.color === "string"
          ? impact.color
          : "#DCEAF4",

      velocityX: Number.isFinite(impact.velocityX)
        ? impact.velocityX
        : 0,

      velocityY: Number.isFinite(impact.velocityY)
        ? impact.velocityY
        : 0,

      depth: Number.isFinite(impact.depth)
        ? Math.max(0.3, Math.min(1.5, impact.depth))
        : 1,

      age: 0,
      duration: 0.55,
    };

    if (this.impacts.length >= this.maxImpacts) {
      this.impacts.shift();
    }

    this.impacts.push(normalizedImpact);

    this.startAnimation();
  }

  startAnimation() {
    if (
      this.destroyed ||
      this.animationId !== null ||
      this.impacts.length === 0
    ) {
      return;
    }

    this.lastTimestamp = null;

    this.animationId = requestAnimationFrame(
      this.animate
    );
  }

  animate = (timestamp) => {
    if (this.destroyed) return;

    this.animationId = null;

    let deltaTime = 0;

    if (this.lastTimestamp !== null) {
      deltaTime = Math.min(
        (timestamp - this.lastTimestamp) / 1000,
        0.05
      );
    }

    this.lastTimestamp = timestamp;

    for (const impact of this.impacts) {
      impact.age += deltaTime;
    }

    this.impacts = this.impacts.filter(
      (impact) => impact.age < impact.duration
    );

    this.clear();

    for (const impact of this.impacts) {
      this.drawImpact(impact);
    }

    if (this.impacts.length > 0) {
      this.animationId = requestAnimationFrame(
        this.animate
      );
    } else {
      this.lastTimestamp = null;
    }
  };

  drawImpact(impact) {
    const ctx = this.context;

    const progress = Math.min(
      impact.age / impact.duration,
      1
    );

    const fade = Math.pow(1 - progress, 1.35);
    const depth = impact.depth;

    const x = impact.x;
    const y = impact.y;

    // Primary expanding water ripple.
    const rippleWidth = (
      2 + progress * 12 * depth
    );

    const rippleHeight = (
      0.7 + progress * 2.2 * depth
    );

    ctx.save();

    ctx.globalAlpha = impact.opacity * fade * 0.75;
    ctx.strokeStyle = impact.color;
    ctx.lineWidth = Math.max(0.55, 1.1 * depth);

    ctx.beginPath();

    ctx.ellipse(
      x,
      y,
      rippleWidth,
      rippleHeight,
      0,
      0,
      Math.PI * 2
    );

    ctx.stroke();

    // Secondary, softer ripple.
    if (impact.age > 0.07) {
      const secondProgress = Math.min(
        (impact.age - 0.07) / (impact.duration - 0.07),
        1
      );

      const secondFade = 1 - secondProgress;

      ctx.globalAlpha =
        impact.opacity * secondFade * 0.3;

      ctx.lineWidth = 0.65;

      ctx.beginPath();

      ctx.ellipse(
        x,
        y,
        1 + secondProgress * 9 * depth,
        0.5 + secondProgress * 1.5 * depth,
        0,
        0,
        Math.PI * 2
      );

      ctx.stroke();
    }

    // Small splash droplets.
    this.drawSplashDroplets(impact, progress, fade);

    // Brief bright highlight at the impact point.
    if (progress < 0.25) {
      ctx.globalAlpha =
        impact.opacity * (1 - progress / 0.25) * 0.65;

      ctx.fillStyle = "#FFFFFF";

      ctx.beginPath();
      ctx.arc(x, y, 1.2 * depth, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawSplashDroplets(impact, progress, fade) {
    const ctx = this.context;

    const directions = [
      { x: -1, y: -1.4, size: 0.85 },
      { x: 0.7, y: -1.8, size: 0.7 },
      { x: 1.4, y: -0.9, size: 0.6 },
    ];

    const gravity = 15;
    const age = impact.age;

    for (const direction of directions) {
      const velocityX =
        direction.x * 17 * impact.depth +
        impact.velocityX * 0.035;

      const velocityY =
        direction.y * 15 * impact.depth;

      const dropletX =
        impact.x + velocityX * age;

      const dropletY =
        impact.y +
        velocityY * age +
        0.5 * gravity * age * age;

      const dropletOpacity =
        impact.opacity * fade * 0.8;

      if (dropletOpacity <= 0.01) continue;

      ctx.globalAlpha = dropletOpacity;
      ctx.fillStyle = impact.color;

      ctx.beginPath();

      ctx.arc(
        dropletX,
        dropletY,
        direction.size * impact.depth * (1 - progress * 0.4),
        0,
        Math.PI * 2
      );

      ctx.fill();
    }
  }

  clear() {
    if (!this.context) return;

    this.context.clearRect(
      0,
      0,
      this.width,
      this.height
    );
  }

  destroy() {
    if (this.destroyed) return;

    this.destroyed = true;

    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    this.impacts.length = 0;
    this.lastTimestamp = null;

    this.clear();

    this.canvas = null;
    this.context = null;
  }

  get activeImpacts() {
    return this.impacts.length;
  }
}

export default MonsoonSurfaceRenderer;
