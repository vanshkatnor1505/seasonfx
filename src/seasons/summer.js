
import { Particle } from "../core/Particle.js";

export const SUMMER_COLORS = [
  "#FDE047",
  "#FBBF24",
  "#F59E0B",
  "#FDBA74",
  "#F97316",
  "#FFF7AE",
];

export const SUMMER_PARTICLE_TYPES = ["pollen", "glow"];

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

export function createSummerParticle({
  width,
  height,
  random = Math.random,
  particleTypes = SUMMER_PARTICLE_TYPES,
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
    particleTypes[Math.floor(random() * particleTypes.length)];

  const particle = new Particle({
    x: random() * width,
    y: random() * height,
    vx: (random() - 0.5) * 12,
    vy: (random() - 0.5) * 16,
    size: particleType === "glow"
      ? 3 + random() * 5
      : 1.5 + random() * 2.5,
    opacity: 0.35 + random() * 0.65,
    rotation: random() * Math.PI * 2,
    rotationSpeed: (random() - 0.5) * 0.8,
  });

  particle.color =
    SUMMER_COLORS[
      Math.floor(random() * SUMMER_COLORS.length)
    ];

  particle.particleType = particleType;

  particle.baseSize = particle.size;

  // Individual floating movement.
  particle.drift = 0.5 + random() * 1.5;
  particle.phase = random() * Math.PI * 2;

  // Different particles float at different speeds.
  particle.floatSpeed = 0.7 + random() * 1.3;

  return particle;
}

function drawPollen(context, size) {
  context.beginPath();

  context.ellipse(
    0,
    0,
    size,
    size * 0.7,
    0,
    0,
    Math.PI * 2
  );

  context.fill();
}

function drawGlow(context, size) {
  context.beginPath();

  context.arc(
    0,
    0,
    size,
    0,
    Math.PI * 2
  );

  context.fill();
}

const SUMMER_DRAWERS = {
  pollen: drawPollen,
  glow: drawGlow,
};

export function drawSummerParticle(context, particle) {
  const {
    x,
    y,
    size,
    opacity,
    rotation,
    color,
    particleType = "pollen",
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

    // Soft luminous appearance.
    context.shadowColor = color;
    context.shadowBlur =
      particleType === "glow" ? size * 3 : size * 1.5;

    drawShape(context, size);
  } finally {
    context.restore();
  }
}
