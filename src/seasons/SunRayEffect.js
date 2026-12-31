
import { SunRayRenderer } from "./SunRayRenderer.js";

export class SunRayEffect {
  constructor({
    canvas,
    rayCount = 7,
    color = "#FFD477",
    intensity = 0.65,
    speed = 1,
    random = Math.random,
    pixelRatio,
  } = {}) {
    if (!canvas) {
      throw new TypeError("A canvas element is required");
    }

    if (
      pixelRatio !== undefined &&
      (!Number.isFinite(pixelRatio) || pixelRatio <= 0)
    ) {
      throw new RangeError("pixelRatio must be positive");
    }

    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to acquire 2D canvas context");
    }

    this.pixelRatio =
      pixelRatio ??
      (typeof window !== "undefined"
        ? Math.min(window.devicePixelRatio || 1, 2)
        : 1);

    this.width = 0;
    this.height = 0;

    this.isDestroyed = false;
    this.isRunning = false;
    this.isPaused = false;

    this.animationFrame = null;
    this.previousTime = null;

    this.renderer = new SunRayRenderer({
      random,
      rayCount,
      color,
      intensity,
      speed,
    });

    const bounds = this.getCanvasSize();

    this.resize(bounds.width, bounds.height);
  }

  getCanvasSize() {
    const bounds = this.canvas.getBoundingClientRect?.();

    return {
      width:
        bounds?.width ||
        this.canvas.clientWidth ||
        this.canvas.width,

      height:
        bounds?.height ||
        this.canvas.clientHeight ||
        this.canvas.height,
    };
  }

  resize(width, height) {
    this.ensureActive();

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

    this.renderer.resize(width, height);

    this.render();
  }

  update(deltaTime) {
    this.ensureActive();

    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError(
        "deltaTime must be a non-negative number"
      );
    }

    this.renderer.update(deltaTime);
  }

  render() {
    if (this.isDestroyed) return;

    this.context.clearRect(
      0,
      0,
      this.width,
      this.height
    );

    this.renderer.render(this.context);
  }

  frame = (timestamp) => {
    if (!this.isRunning || this.isPaused || this.isDestroyed) {
      return;
    }

    if (this.previousTime === null) {
      this.previousTime = timestamp;
    }

    const deltaTime = Math.min(
      Math.max((timestamp - this.previousTime) / 1000, 0),
      0.05
    );

    this.previousTime = timestamp;

    this.update(deltaTime);
    this.render();

    this.animationFrame = requestAnimationFrame(this.frame);
  };

  start() {
    this.ensureActive();

    if (this.isRunning) return;

    this.isRunning = true;
    this.isPaused = false;
    this.previousTime = null;

    this.animationFrame = requestAnimationFrame(this.frame);
  }

  pause() {
    if (!this.isRunning || this.isDestroyed) return;

    this.isPaused = true;

    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    this.previousTime = null;
  }

  resume() {
    this.ensureActive();

    if (!this.isRunning || !this.isPaused) return;

    this.isPaused = false;
    this.previousTime = null;

    this.animationFrame = requestAnimationFrame(this.frame);
  }

  stop() {
    if (this.isDestroyed) return;

    this.isRunning = false;
    this.isPaused = false;

    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    this.previousTime = null;
  }

  setIntensity(intensity) {
    this.ensureActive();
    this.renderer.setIntensity(intensity);
    this.render();
  }

  setSpeed(speed) {
    this.ensureActive();
    this.renderer.setSpeed(speed);
  }

  setColor(color) {
    this.ensureActive();
    this.renderer.setColor(color);
    this.render();
  }

  ensureActive() {
    if (this.isDestroyed) {
      throw new Error("SunRayEffect has been destroyed");
    }
  }

  destroy() {
    if (this.isDestroyed) return;

    this.stop();
    this.renderer.destroy();

    this.context.clearRect(
      0,
      0,
      this.width,
      this.height
    );

    this.isDestroyed = true;
  }
}
