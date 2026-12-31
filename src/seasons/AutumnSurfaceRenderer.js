
import { drawAutumnLeaf } from "./autumn.js";

export class AutumnSurfaceRenderer {
  constructor(canvas, { pixelRatio, maxFlyingLeaves = 80 } = {}) {
    if (!canvas || typeof canvas.getContext !== "function") {
      throw new TypeError("A valid HTML canvas element is required");
    }

    if (!Number.isInteger(maxFlyingLeaves) || maxFlyingLeaves < 1) {
      throw new RangeError("maxFlyingLeaves must be a positive integer");
    }

    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to create 2D canvas context");
    }

    this.pixelRatio = pixelRatio ?? globalThis.devicePixelRatio ?? 1;

    if (!Number.isFinite(this.pixelRatio) || this.pixelRatio <= 0) {
      throw new RangeError("pixelRatio must be positive");
    }

    this.width = 0;
    this.height = 0;

    this.maxFlyingLeaves = maxFlyingLeaves;
    this.flyingLeaves = [];

    this.animationId = null;
    this.lastTimestamp = null;
    this.isDestroyed = false;

    this.onUpdate = null;
    this.onLeafSettled = null;

    this.animate = this.animate.bind(this);
  }

  resize(width, height) {
    if (this.isDestroyed) {
      throw new Error("AutumnSurfaceRenderer has been destroyed");
    }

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

    this.drawCurrentFrame();
  }

  clear() {
    if (!this.context) return;

    this.context.clearRect(0, 0, this.width, this.height);
  }

  draw(accumulator, { opacity = 1 } = {}) {
    if (this.isDestroyed) return;

    if (
      !accumulator ||
      typeof accumulator.getLeaves !== "function"
    ) {
      throw new TypeError("A valid AutumnAccumulator is required");
    }

    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
      throw new RangeError("opacity must be between 0 and 1");
    }

    this.clear();

    if (opacity === 0) return;

    const leaves = accumulator.getLeaves();

    const sortedLeaves = [...leaves].sort(
      (a, b) => a.size - b.size
    );

    this.context.save();

    try {
      for (const leaf of sortedLeaves) {
        this.drawLeaf({
          ...leaf,
          y: this.height - leaf.y,
          opacity: (leaf.opacity ?? 1) * opacity
        });
      }

      for (const leaf of this.flyingLeaves) {
        this.drawLeaf({
          ...leaf,
          opacity: (leaf.opacity ?? 1) * opacity
        });
      }
    } finally {
      this.context.restore();
    }
  }

  drawCurrentFrame() {
    if (this.isDestroyed || !this.context) return;

    if (this.onUpdate) {
      this.onUpdate();
    } else {
      this.clear();
    }
  }

  drawLeaf(leaf) {
    const context = this.context;

    context.save();

    try {
      context.globalAlpha *= leaf.opacity ?? 1;

      context.shadowColor = "rgba(45, 25, 10, 0.22)";
      context.shadowBlur = Math.max(1, leaf.size * 0.12);
      context.shadowOffsetX = 1;
      context.shadowOffsetY = 1.5;

      drawAutumnLeaf(context, leaf);
    } finally {
      context.restore();
    }
  }

  addFlyingLeaves(leaves) {
    if (this.isDestroyed || !Array.isArray(leaves)) {
      return 0;
    }

    let added = 0;

    for (const leaf of leaves) {
      if (this.flyingLeaves.length >= this.maxFlyingLeaves) {
        break;
      }

      if (
        !leaf ||
        !Number.isFinite(leaf.x) ||
        !Number.isFinite(leaf.y) ||
        !Number.isFinite(leaf.size) ||
        leaf.size <= 0
      ) {
        continue;
      }

      const duration = leaf.duration ?? 2.5;

      if (!Number.isFinite(duration) || duration <= 0) {
        continue;
      }

      const opacity = Number.isFinite(leaf.opacity)
        ? Math.max(0, Math.min(1, leaf.opacity))
        : 1;

      this.flyingLeaves.push({
        ...leaf,

        vx: Number.isFinite(leaf.vx) ? leaf.vx : 0,
        vy: Number.isFinite(leaf.vy) ? leaf.vy : -30,

        rotationSpeed: Number.isFinite(leaf.rotationSpeed)
          ? leaf.rotationSpeed
          : 1,

        rotation: Number.isFinite(leaf.rotation)
          ? leaf.rotation
          : 0,

        age: 0,
        duration,
        opacity,
        baseOpacity: opacity
      });

      added++;
    }

    if (added > 0) {
      this.startAnimation();
      this.drawCurrentFrame();
    }

    return added;
  }

  settleLeaf(leaf) {
    if (!this.onLeafSettled || this.width <= 0) {
      return;
    }

    const safeX = Math.max(
      0,
      Math.min(this.width - 0.001, leaf.x)
    );

    this.onLeafSettled({
      x: safeX,
      size: leaf.size,
      rotation: leaf.rotation,
      color: leaf.color,
      leafType: leaf.leafType,
      opacity: leaf.baseOpacity ?? leaf.opacity ?? 1
    });
  }

  startAnimation() {
    if (
      this.isDestroyed ||
      this.animationId !== null ||
      this.flyingLeaves.length === 0
    ) {
      return;
    }

    this.lastTimestamp = null;
    this.animationId = requestAnimationFrame(this.animate);
  }

  animate(timestamp) {
    this.animationId = null;

    if (this.isDestroyed) return;

    const deltaTime =
      this.lastTimestamp === null
        ? 0
        : Math.min(
            0.05,
            Math.max(0, (timestamp - this.lastTimestamp) / 1000)
          );

    this.lastTimestamp = timestamp;

    const remainingLeaves = [];

    for (const leaf of this.flyingLeaves) {
      const previousY = leaf.y;

      leaf.age += deltaTime;

      leaf.x += leaf.vx * deltaTime;
      leaf.y += leaf.vy * deltaTime;

      leaf.vy += 75 * deltaTime;
      leaf.rotation += leaf.rotationSpeed * deltaTime;

      const groundY = this.height - Math.max(
        1,
        leaf.size * 0.35
      );

      const crossedGround =
        previousY < groundY &&
        leaf.y >= groundY &&
        leaf.vy > 0;

      const alreadyAtGround =
        leaf.y >= groundY &&
        leaf.vy >= 0;

      const expired =
        leaf.age >= leaf.duration ||
        leaf.age >= leaf.duration * 3;

      const outsideHorizontalBounds =
        leaf.x < -leaf.size ||
        leaf.x > this.width + leaf.size;

      if (crossedGround) {
        // Interpolate the exact landing position.
        const distance = leaf.y - previousY;
        const progress = distance > 0
          ? Math.max(
              0,
              Math.min(1, (groundY - previousY) / distance)
            )
          : 1;

        leaf.x -= leaf.vx * deltaTime * (1 - progress);
        leaf.y = groundY;

        this.settleLeaf(leaf);
        continue;
      }

      if (alreadyAtGround) {
        leaf.y = groundY;
        this.settleLeaf(leaf);
        continue;
      }

      if (outsideHorizontalBounds) {
        continue;
      }

      // Avoid freezing a leaf indefinitely if unusual physics
      // or external input prevents it from reaching the ground.
      if (expired) {
        leaf.y = groundY;
        this.settleLeaf(leaf);
        continue;
      }

      // Keep scattered leaves visible throughout their flight.
      const fadeProgress = Math.min(
        1,
        leaf.age / Math.max(leaf.duration, 0.001)
      );

      leaf.opacity = leaf.baseOpacity * (
        1 - fadeProgress * 0.2
      );

      remainingLeaves.push(leaf);
    }

    this.flyingLeaves = remainingLeaves;

    this.drawCurrentFrame();

    if (this.flyingLeaves.length > 0) {
      this.animationId = requestAnimationFrame(this.animate);
    } else {
      this.lastTimestamp = null;
    }
  }

  setUpdateCallback(callback) {
    if (callback !== undefined && typeof callback !== "function") {
      throw new TypeError("callback must be a function");
    }

    this.onUpdate = callback ?? null;
  }

  setLeafSettledCallback(callback) {
    if (callback !== undefined && typeof callback !== "function") {
      throw new TypeError("callback must be a function");
    }

    this.onLeafSettled = callback ?? null;
  }

  stopAnimation() {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    this.lastTimestamp = null;
  }

  destroy() {
    if (this.isDestroyed) return;

    this.stopAnimation();

    this.flyingLeaves = [];

    this.onUpdate = null;
    this.onLeafSettled = null;

    this.clear();

    this.width = 0;
    this.height = 0;

    this.canvas = null;
    this.context = null;

    this.isDestroyed = true;
  }

  get activeFlyingLeaves() {
    return this.flyingLeaves.length;
  }

  get isAnimating() {
    return this.animationId !== null;
  }
}

export default AutumnSurfaceRenderer;
