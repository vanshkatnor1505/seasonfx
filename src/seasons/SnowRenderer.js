
export class SnowRenderer {
  constructor(canvas, { pixelRatio } = {}) {
    if (!canvas || typeof canvas.getContext !== "function") {
      throw new TypeError("A valid HTML canvas element is required");
    }

    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to create 2D canvas context");
    }

    this.pixelRatio =
      pixelRatio ?? globalThis.devicePixelRatio ?? 1;

    if (!Number.isFinite(this.pixelRatio) || this.pixelRatio <= 0) {
      throw new RangeError("pixelRatio must be positive");
    }

    this.width = 0;
    this.height = 0;
  }

  resize(width, height) {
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
      0,
    );
  }

  clear() {
    this.context.clearRect(0, 0, this.width, this.height);
  }

  draw(accumulator, {
    color = "#FFFFFF",
    shadowColor = "rgba(147, 197, 253, 0.28)",
    highlightColor = "rgba(255, 255, 255, 0.85)",
    opacity = 1,
  } = {}) {
    if (!accumulator || typeof accumulator.getProfile !== "function") {
      throw new TypeError("A valid SnowAccumulator is required");
    }

    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
      throw new RangeError("opacity must be between 0 and 1");
    }

    if (typeof color !== "string" || !color.trim()) {
      throw new TypeError("color must be a non-empty string");
    }

    this.clear();

    const profile = accumulator.getProfile();

    if (profile.length === 0 || accumulator.isEmpty || opacity === 0) {
      return;
    }

    const context = this.context;
    const resolution = accumulator.resolution;

    context.save();
    context.globalAlpha = opacity;

    // Main snow body.
    context.beginPath();
    context.moveTo(0, 0);

    for (let index = 0; index < profile.length; index++) {
      const x = index * resolution;
      const y = Math.max(0, profile[index]);

      context.lineTo(x, y);
    }

    context.lineTo(this.width, 0);
    context.closePath();

    const gradient = context.createLinearGradient(
      0,
      0,
      0,
      accumulator.maxHeight,
    );

    gradient.addColorStop(0, highlightColor);
    gradient.addColorStop(0.35, color);
    gradient.addColorStop(1, shadowColor);

    context.fillStyle = gradient;
    context.fill();

    // Soft upper edge.
    context.beginPath();

    for (let index = 0; index < profile.length; index++) {
      const x = index * resolution;
      const y = Math.max(0, profile[index]);

      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }

    context.strokeStyle = highlightColor;
    context.lineWidth = 1.5;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();

    // Subtle surface highlights.
    context.globalAlpha = opacity * 0.35;
    context.fillStyle = "#FFFFFF";

    for (let index = 0; index < profile.length; index++) {
      const depth = profile[index];

      if (depth < 2 || index % 3 !== 0) {
        continue;
      }

      const x = index * resolution;
      const y = depth * 0.45;

      context.beginPath();
      context.arc(x, y, 0.7, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();
  }

  destroy() {
    this.clear();
    this.width = 0;
    this.height = 0;
  }
}
