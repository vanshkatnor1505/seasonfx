
export class CanvasRenderer {
  constructor(canvas, { pixelRatio } = {}) {
    if (!canvas || typeof canvas.getContext !== "function") {
      throw new TypeError("A valid HTML canvas element is required");
    }

    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to create 2D canvas context");
    }

    if (pixelRatio !== undefined &&
        (!Number.isFinite(pixelRatio) || pixelRatio <= 0)) {
      throw new RangeError("pixelRatio must be a positive number");
    }

    this.pixelRatio =
      pixelRatio ?? globalThis.devicePixelRatio ?? 1;

    if (!Number.isFinite(this.pixelRatio) || this.pixelRatio <= 0) {
      throw new RangeError("pixelRatio must be a positive number");
    }

    this.width = 0;
    this.height = 0;
  }

  resize(width, height) {
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width < 0 ||
      height < 0
    ) {
      throw new RangeError("Canvas dimensions must be non-negative numbers");
    }

    this.width = width;
    this.height = height;

    this.canvas.width = Math.round(width * this.pixelRatio);
    this.canvas.height = Math.round(height * this.pixelRatio);

    this.context.setTransform(
      this.pixelRatio,
      0,
      0,
      this.pixelRatio,
      0,
      0
    );
  }

  clear() {
    this.context.clearRect(0, 0, this.width, this.height);
  }

  render(particles, drawParticle) {
    if (!Array.isArray(particles)) {
      throw new TypeError("particles must be an array");
    }

    if (typeof drawParticle !== "function") {
      throw new TypeError("drawParticle must be a function");
    }

    this.clear();

    for (const particle of particles) {
      this.context.save();

      try {
        drawParticle(this.context, particle);
      } finally {
        this.context.restore();
      }
    }
  }
}
