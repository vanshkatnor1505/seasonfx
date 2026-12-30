
import { Particle } from "../core/Particle.js";

export const WINTER_PARTICLE_TYPES = [
  "classic",
  "dendritic",
  "stellar",
  "soft"
];

export const WINTER_COLORS = [
  "#FFFFFF",
  "#E2E8F0",
  "#DBEAFE",
  "#F0F9FF"
];

function randomBetween(random, min, max) {
  return min + random() * (max - min);
}

function selectType(random, particleTypes) {
  if (
    !Array.isArray(particleTypes) ||
    particleTypes.length === 0 ||
    particleTypes.some(
      (type) => !WINTER_PARTICLE_TYPES.includes(type)
    )
  ) {
    throw new TypeError(
      "particleTypes must contain valid winter particle types"
    );
  }

  return particleTypes[
    Math.floor(random() * particleTypes.length)
  ];
}

export function createSnowflake({
  width,
  height,
  random = Math.random,
  particleTypes = WINTER_PARTICLE_TYPES
} = {}) {
  if (!Number.isFinite(width) || width <= 0) {
    throw new RangeError("width must be a positive number");
  }

  if (!Number.isFinite(height) || height <= 0) {
    throw new RangeError("height must be a positive number");
  }

  if (typeof random !== "function") {
    throw new TypeError("random must be a function");
  }

  const type = selectType(random, particleTypes);

  const size = type === "soft"
    ? randomBetween(random, 1, 3)
    : randomBetween(random, 2, 6);

  const particle = new Particle({
    x: random() * width,
    y: random() * height,
    vx: randomBetween(random, -12, 12),
    vy: randomBetween(random, 20, 60),
    size,
    opacity: randomBetween(random, 0.4, 0.9),
    rotation: random() * Math.PI * 2,
    rotationSpeed: randomBetween(random, -0.75, 0.75)
  });

  particle.color = WINTER_COLORS[
    Math.floor(random() * WINTER_COLORS.length)
  ];

  particle.type = type;

  return particle;
}

function drawClassic(context, size) {
  context.beginPath();

  for (let arm = 0; arm < 6; arm++) {
    const angle = (Math.PI * 2 * arm) / 6;

    context.moveTo(0, 0);
    context.lineTo(
      Math.cos(angle) * size,
      Math.sin(angle) * size
    );
  }

  context.stroke();
}

function drawDendritic(context, size) {
  context.beginPath();

  for (let arm = 0; arm < 6; arm++) {
    const angle = (Math.PI * 2 * arm) / 6;

    const dx = Math.cos(angle);
    const dy = Math.sin(angle);

    context.moveTo(0, 0);
    context.lineTo(dx * size, dy * size);

    for (const distance of [0.4, 0.7]) {
      const branchX = dx * size * distance;
      const branchY = dy * size * distance;

      const branchLength = size * 0.3;
      const branchAngle = 0.65;

      for (const direction of [-1, 1]) {
        const angleOffset = Math.atan2(dy, dx)
          + Math.PI
          + direction * branchAngle;

        context.moveTo(branchX, branchY);
        context.lineTo(
          branchX + Math.cos(angleOffset) * branchLength,
          branchY + Math.sin(angleOffset) * branchLength
        );
      }
    }
  }

  context.stroke();
}

function drawStellar(context, size) {
  context.beginPath();

  for (let arm = 0; arm < 6; arm++) {
    const angle = (Math.PI * 2 * arm) / 6;

    const dx = Math.cos(angle);
    const dy = Math.sin(angle);

    context.moveTo(0, 0);
    context.lineTo(dx * size, dy * size);

    const branchDistance = size * 0.65;
    const branchLength = size * 0.25;

    const branchX = dx * branchDistance;
    const branchY = dy * branchDistance;

    for (const direction of [-1, 1]) {
      const branchAngle = angle + direction * Math.PI / 3;

      context.moveTo(branchX, branchY);
      context.lineTo(
        branchX + Math.cos(branchAngle) * branchLength,
        branchY + Math.sin(branchAngle) * branchLength
      );
    }
  }

  context.stroke();
}

function drawSoft(context, size) {
  context.beginPath();
  context.arc(0, 0, size, 0, Math.PI * 2);
  context.fill();
}

export function drawSnowflake(context, particle) {
  const {
    x,
    y,
    size,
    opacity,
    rotation,
    color,
    type = "classic"
  } = particle;

  context.save();

  context.translate(x, y);
  context.rotate(rotation);

  context.globalAlpha = opacity;
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = Math.max(0.7, size * 0.2);
  context.lineCap = "round";
  context.lineJoin = "round";

  switch (type) {
    case "dendritic":
      drawDendritic(context, size);
      break;

    case "stellar":
      drawStellar(context, size);
      break;

    case "soft":
      drawSoft(context, size);
      break;

    case "classic":
    default:
      drawClassic(context, size);
      break;
  }

  context.restore();
}
