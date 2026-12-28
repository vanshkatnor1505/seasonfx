import { Particle } from "../core/Particle.js";

export const SPRING_COLORS = [
  "#F9A8D4",
  "#FBCFE8",
  "#FDA4AF",
  "#FDBA74",
  "#C4B5FD",
  "#FFFFFF",
];

export const SPRING_PARTICLE_TYPES = ["petal", "blossom"];

const PETAL_COLORS = SPRING_COLORS;

function validateParticleTypes(particleTypes) {
  if (
    !Array.isArray(particleTypes) ||
    particleTypes.length === 0 ||
    particleTypes.some((type) => !SPRING_PARTICLE_TYPES.includes(type))
  ) {
    throw new TypeError(
      `particleTypes must contain valid types: ${SPRING_PARTICLE_TYPES.join(", ")}`,
    );
  }
}

export function createSpringParticle({
  width,
  height,
  random = Math.random,
  particleTypes = SPRING_PARTICLE_TYPES,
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

  const particle = new Particle({
    x: random() * width,
    y: random() * height,
    vx: (random() - 0.5) * 30,
    vy: 18 + random() * 32,
    size: 5 + random() * 7,
    opacity: 0.65 + random() * 0.35,
    rotation: random() * Math.PI * 2,
    rotationSpeed: (random() - 0.5) * 2,
  });

  particle.color = PETAL_COLORS[Math.floor(random() * PETAL_COLORS.length)];

  particle.particleType =
    particleTypes[Math.floor(random() * particleTypes.length)];

  // Preserve the original size for future particle type changes.
  particle.baseSize = particle.size;

  // Blossoms are slightly smaller than individual petals.
  if (particle.particleType === "blossom") {
    particle.size *= 0.65;
  }

  // Individual movement variation for natural animation.
  particle.drift = 0.5 + random() * 1.5;
  particle.phase = random() * Math.PI * 2;

  return particle;
}

function drawPetal(context, size) {
  context.beginPath();

  context.moveTo(0, -size);

  context.bezierCurveTo(
    size * 0.85,
    -size * 0.7,
    size * 0.9,
    size * 0.5,
    0,
    size,
  );

  context.bezierCurveTo(
    -size * 0.9,
    size * 0.5,
    -size * 0.85,
    -size * 0.7,
    0,
    -size,
  );

  context.fill();

  // Subtle central petal vein.
  context.beginPath();
  context.moveTo(0, -size * 0.65);
  context.lineTo(0, size * 0.65);
  context.stroke();
}

function drawBlossom(context, size) {
  const petalCount = 5;
  const petalLength = size * 0.65;
  const petalWidth = size * 0.34;

  for (let i = 0; i < petalCount; i++) {
    const angle = (Math.PI * 2 * i) / petalCount;
    const petalCenterDistance = size * 0.28 + petalLength * 0.45;

    context.beginPath();

    context.ellipse(
      Math.sin(angle) * petalCenterDistance,
      -Math.cos(angle) * petalCenterDistance,
      petalWidth,
      petalLength * 0.55,
      angle,
      0,
      Math.PI * 2,
    );

    context.fill();
  }

  // Flower center.
  context.beginPath();

  context.arc(0, 0, size * 0.2, 0, Math.PI * 2);

  context.fillStyle = "#FBBF24";
  context.fill();
}

const SPRING_DRAWERS = {
  petal: drawPetal,
  blossom: drawBlossom,
};

export function drawSpringParticle(context, particle) {
  const {
    x,
    y,
    size,
    opacity,
    rotation,
    color,
    particleType = "petal",
  } = particle;

  const drawShape = SPRING_DRAWERS[particleType];

  if (!drawShape) {
    throw new RangeError(`Unsupported spring particle type: "${particleType}"`);
  }

  context.save();

  try {
    context.translate(x, y);
    context.rotate(rotation);

    context.globalAlpha = opacity;
    context.fillStyle = color;
    context.strokeStyle = "rgba(255,255,255,0.55)";
    context.lineWidth = Math.max(0.4, size * 0.045);
    context.lineCap = "round";
    context.lineJoin = "round";

    drawShape(context, size);
  } finally {
    context.restore();
  }
}
