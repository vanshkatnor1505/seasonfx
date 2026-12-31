
const TRAIL_COLORS = [
  "#FFF4C2",
  "#FFE49A",
  "#FFD166",
  "#FFC04D",
  "#F5A623",
];

export class SunlightTrailRenderer {
  constructor(options = {}) {
    const colors = Object.hasOwn(options, "colors")
      ? options.colors
      : TRAIL_COLORS;
    const glowStrength = options.glowStrength ?? 0.3;
    if (
      !Array.isArray(colors) ||
      colors.length === 0 ||
      colors.some(
        (color) => typeof color !== "string" || !color.trim()
      )
    ) {
      throw new TypeError("colors must be a non-empty array of strings");
    }

    if (
      !Number.isFinite(glowStrength) ||
      glowStrength < 0 ||
      glowStrength > 3
    ) {
      throw new RangeError("glowStrength must be between 0 and 3");
    }

    this.colors = [...colors];
    this.glowStrength = glowStrength;
  }

  drawParticle(context, particle) {
    const color =
      this.colors[
        particle.colorIndex % this.colors.length
      ];

    const alpha = particle.opacity;

    if (alpha <= 0) return;

    context.save();

    try {
      context.translate(particle.x, particle.y);

      // Subtle warm outer glow.
      context.globalAlpha = alpha * 0.2;
      context.fillStyle = color;
      context.shadowColor = color;
      context.shadowBlur =
        particle.size * 5 * this.glowStrength;

      context.beginPath();
      context.arc(
        0,
        0,
        particle.size * 1.8,
        0,
        Math.PI * 2
      );
      context.fill();

      // Small bright particle core.
      context.globalAlpha = alpha * 0.75;
      context.shadowBlur =
        particle.size * 2 * this.glowStrength;

      context.beginPath();
      context.arc(
        0,
        0,
        particle.size * 0.55,
        0,
        Math.PI * 2
      );
      context.fill();
    } finally {
      context.restore();
    }
  }

  render(context, trail) {
    if (!context || typeof context.save !== "function") {
      throw new TypeError("A valid canvas context is required");
    }

    if (!trail || !Array.isArray(trail.particles)) {
      throw new TypeError("A valid SunlightTrail instance is required");
    }

    for (const particle of trail.particles) {
      this.drawParticle(context, particle);
    }
  }

  setColors(colors) {
    if (
      !Array.isArray(colors) ||
      colors.length === 0 ||
      colors.some(
        (color) => typeof color !== "string" || !color.trim()
      )
    ) {
      throw new TypeError("colors must be a non-empty array of strings");
    }

    this.colors = [...colors];
  }

  setGlowStrength(value) {
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      value > 3
    ) {
      throw new RangeError("glowStrength must be between 0 and 3");
    }

    this.glowStrength = value;
  }

  destroy() {
    this.colors = [];
  }
}
