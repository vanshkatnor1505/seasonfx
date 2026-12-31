
import { Particle } from "../core/Particle.js";

export const SUMMER_COLORS = [
  "#FFF4B0",
  "#FFE082",
  "#FFD166",
  "#FFC04D",
  "#F6AD45",
  "#F5A623",
  "#FFE8A3",
];

export const SUMMER_PARTICLE_TYPES = [
  "dust",
  "mote",
  "spark",
  "orb",
  "pollen",
  "glow",
];

const DEFAULT_PARTICLE_TYPES = [
  "dust",
  "mote",
  "spark",
  "orb",
];

function validateParticleTypes(particleTypes) {
  if (
    !Array.isArray(particleTypes) ||
    particleTypes.length === 0 ||
    particleTypes.some(
      (type) => !SUMMER_PARTICLE_TYPES.includes(type)
    )
  ) {
    throw new TypeError(
      `particleTypes must contain valid types: ${SUMMER_PARTICLE_TYPES.join(", ")}`
    );
  }
}

function randomBetween(random, min, max) {
  return min + random() * (max - min);
}

export function createSummerParticle({
  width,
  height,
  random = Math.random,
  particleTypes = DEFAULT_PARTICLE_TYPES,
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

  validateParticleTypes(particleTypes);

  const particleType =
    particleTypes[
      Math.floor(random() * particleTypes.length)
    ];

  const sizeRanges = {
    dust: [0.7, 1.6],
    mote: [1.2, 2.5],
    spark: [1.1, 2.2],
    orb: [2.5, 4.5],
    pollen: [1, 2],
    glow: [2.5, 4],
  };

  const [minSize, maxSize] = sizeRanges[particleType];

  const particle = new Particle({
    x: random() * width,
    y: random() * height,
    vx: randomBetween(random, -3, 3),
    vy: randomBetween(random, -5, -1),
    size: randomBetween(random, minSize, maxSize),
    opacity: randomBetween(random, 0.3, 0.8),
    rotation: random() * Math.PI * 2,
    rotationSpeed: randomBetween(random, -0.3, 0.3),
  });

  particle.color =
    SUMMER_COLORS[
      Math.floor(random() * SUMMER_COLORS.length)
    ];

  particle.particleType = particleType;
  particle.baseSize = particle.size;

  // Individual floating behaviour.
  particle.drift = randomBetween(random, 0.4, 1.4);
  particle.phase = random() * Math.PI * 2;
  particle.floatSpeed = randomBetween(random, 0.35, 0.9);

  // Subtle variation in brightness.
  particle.baseOpacity = particle.opacity;
  particle.opacityPhase = random() * Math.PI * 2;
  particle.opacitySpeed = randomBetween(random, 0.5, 1.2);

  // Depth variation.
  particle.depth = randomBetween(random, 0.35, 1);

  return particle;
}

function drawDust(context, size) {
  context.beginPath();
  context.arc(0, 0, size, 0, Math.PI * 2);
  context.fill();
}

function drawMote(context, size) {
  context.beginPath();
  context.ellipse(
    0,
    0,
    size,
    size * 0.75,
    0,
    0,
    Math.PI * 2
  );
  context.fill();
}

function drawSpark(context, size) {
  context.beginPath();

  context.moveTo(0, -size * 2.2);
  context.lineTo(size * 0.35, -size * 0.35);
  context.lineTo(size * 2.2, 0);
  context.lineTo(size * 0.35, size * 0.35);
  context.lineTo(0, size * 2.2);
  context.lineTo(-size * 0.35, size * 0.35);
  context.lineTo(-size * 2.2, 0);
  context.lineTo(-size * 0.35, -size * 0.35);

  context.closePath();
  context.fill();
}

function drawOrb(context, size) {
  context.beginPath();
  context.arc(0, 0, size, 0, Math.PI * 2);
  context.fill();

  // Small illuminated centre.
  context.globalAlpha *= 0.55;
  context.beginPath();
  context.arc(0, 0, size * 0.35, 0, Math.PI * 2);
  context.fill();
}

const SUMMER_DRAWERS = {
  dust: drawDust,
  mote: drawMote,
  spark: drawSpark,
  orb: drawOrb,

  // Backward-compatible aliases.
  pollen: drawMote,
  glow: drawOrb,
};

export function drawSummerParticle(context, particle) {
  const {
    x,
    y,
    size,
    opacity,
    rotation,
    color,
    particleType = "dust",
  } = particle;

  const drawShape = SUMMER_DRAWERS[particleType];

  if (!drawShape) {
    throw new RangeError(
      `Unsupported summer particle type: "${particleType}"`
    );
  }

  context.save();

  try {
    context.translate(x, y);
    context.rotate(rotation);

    context.globalAlpha = opacity;
    context.fillStyle = color;

    context.shadowColor = color;

    switch (particleType) {
      case "dust":
      case "pollen":
        context.shadowBlur = size * 2;
        break;

      case "mote":
        context.shadowBlur = size * 3;
        break;

      case "spark":
        context.shadowBlur = size * 5;
        break;

      case "orb":
      case "glow":
        context.shadowBlur = size * 4;
        break;

      default:
        context.shadowBlur = size * 2;
    }

    drawShape(context, size);
  } finally {
    context.restore();
  }
}
