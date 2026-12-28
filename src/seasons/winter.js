
import { Particle } from "../core/Particle.js";

export function createSnowflake({
  width,
  height,
  random = Math.random
} = {}) {
  if (!Number.isFinite(width) || width <= 0) {
    throw new RangeError("width must be a positive number");
  }

  if (!Number.isFinite(height) || height <= 0) {
    throw new RangeError("height must be a positive number");
  }

  const particle = new Particle({
    x: random() * width,
    y: random() * height,
    vx: (random() - 0.5) * 25,
    vy: 20 + random() * 40,
    size: 2 + random() * 4,
    opacity: 0.4 + random() * 0.5,
    rotation: random() * Math.PI * 2,
    rotationSpeed: (random() - 0.5) * 1.5
  });

  particle.color = "#FFFFFF";

  return particle;
}

export function drawSnowflake(context, particle) {
  const { x, y, size, opacity, rotation, color } = particle;

  context.save();

  context.translate(x, y);
  context.rotate(rotation);

  context.globalAlpha = opacity;
  context.strokeStyle = color;
  context.lineWidth = Math.max(0.7, size * 0.2);
  context.lineCap = "round";

  context.beginPath();

  for (let arm = 0; arm < 6; arm++) {
    const angle = (Math.PI * 2 * arm) / 6;

    const endX = Math.cos(angle) * size;
    const endY = Math.sin(angle) * size;

    context.moveTo(0, 0);
    context.lineTo(endX, endY);
  }

  context.stroke();
  context.restore();
}
