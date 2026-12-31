
import { Particle } from "../core/Particle.js";

export const SAKURA_PARTICLE_TYPES = [
  "petal",
  "cluster",
  "fragment",
  "glow",
];

export const SAKURA_COLORS = [
  "#FBCFE8",
  "#F9A8D4",
  "#F472B6",
  "#FDA4AF",
  "#FFF1F2",
  "#FFFFFF",
];

function randomBetween(random, min, max) {
  return min + random() * (max - min);
}

function validateRandom(random) {
  if (typeof random !== "function") {
    throw new TypeError("random must be a function");
  }
}

function validateParticleTypes(particleTypes) {
  if (
    !Array.isArray(particleTypes) ||
    particleTypes.length === 0 ||
    particleTypes.some(
      (type) => !SAKURA_PARTICLE_TYPES.includes(type)
    )
  ) {
    throw new TypeError(
      `particleTypes must contain valid types: ${SAKURA_PARTICLE_TYPES.join(", ")}`
    );
  }
}

export function createSakuraParticle({
  width,
  height,
  random = Math.random,
  particleTypes = SAKURA_PARTICLE_TYPES,
} = {}) {
  if (!Number.isFinite(width) || width <= 0) {
    throw new RangeError("width must be a positive number");
  }

  if (!Number.isFinite(height) || height <= 0) {
    throw new RangeError("height must be a positive number");
  }

  validateRandom(random);
  validateParticleTypes(particleTypes);

  const type =
    particleTypes[
      Math.floor(random() * particleTypes.length)
    ];

  const sizeRanges = {
    petal: [3.5, 7],
    cluster: [5, 8],
    fragment: [1.5, 3],
    glow: [1, 2.2],
  };

  const [minSize, maxSize] = sizeRanges[type];

  const particle = new Particle({
    x: random() * width,
    y: random() * height,
    vx: randomBetween(random, -18, 18),
    vy: randomBetween(random, 15, 45),
    size: randomBetween(random, minSize, maxSize),
    opacity: randomBetween(random, 0.4, 0.9),
    rotation: random() * Math.PI * 2,
    rotationSpeed: randomBetween(random, -1.5, 1.5),
  });

  particle.baseVx = particle.vx;
  particle.baseVy = particle.vy;
  particle.baseSize = particle.size;

  particle.color =
    SAKURA_COLORS[
      Math.floor(random() * SAKURA_COLORS.length)
    ];

  particle.type = type;

  particle.depth = randomBetween(random, 0.45, 1.2);

  particle.swayPhase = random() * Math.PI * 2;
  particle.swaySpeed = randomBetween(random, 0.7, 1.8);
  particle.swayAmount = randomBetween(random, 3, 12);

  particle.flutterPhase = random() * Math.PI * 2;
  particle.flutterSpeed = randomBetween(random, 1, 3);

  // Individual petal variation.
  particle.widthScale = randomBetween(random, 0.8, 1.15);
  particle.flutterAmount = randomBetween(random, 0.7, 1.3);

  return particle;
}

// ==========================================
// PETAL SHAPE
// ==========================================

function drawPetal(context, size, widthScale = 1) {
  const width = size * widthScale;

  context.beginPath();

  context.moveTo(0, size);

  context.bezierCurveTo(
    -width * 0.45,
    size * 0.65,
    -width * 0.95,
    -size * 0.25,
    -width * 0.55,
    -size * 0.75
  );

  context.bezierCurveTo(
    -width * 0.28,
    -size * 1.15,
    width * 0.28,
    -size * 1.15,
    width * 0.55,
    -size * 0.75
  );

  context.bezierCurveTo(
    width * 0.95,
    -size * 0.25,
    width * 0.45,
    size * 0.65,
    0,
    size
  );

  context.closePath();
  context.fill();

  // Soft central crease.
  context.beginPath();
  context.moveTo(0, size * 0.75);
  context.quadraticCurveTo(
    width * 0.05,
    -size * 0.1,
    0,
    -size * 0.85
  );

  context.strokeStyle = "rgba(255,255,255,0.34)";
  context.lineWidth = Math.max(0.35, size * 0.055);
  context.lineCap = "round";
  context.stroke();
}

// ==========================================
// BLOSSOM
// ==========================================

function drawBlossom(context, size) {
  const petalCount = 5;

  for (let index = 0; index < petalCount; index++) {
    context.save();

    context.rotate(
      (Math.PI * 2 * index) / petalCount
    );

    context.translate(0, -size * 0.3);

    context.beginPath();

    context.ellipse(
      0,
      -size * 0.34,
      size * 0.3,
      size * 0.58,
      0,
      0,
      Math.PI * 2
    );

    context.fill();

    context.restore();
  }

  // Blossom centre.
  context.beginPath();
  context.arc(0, 0, size * 0.16, 0, Math.PI * 2);

  context.fillStyle = "#FBBF24";
  context.fill();

  // Tiny stamens.
  context.fillStyle = "rgba(180,83,9,0.7)";

  for (let index = 0; index < 5; index++) {
    const angle = (Math.PI * 2 * index) / 5;

    context.beginPath();
    context.arc(
      Math.cos(angle) * size * 0.24,
      Math.sin(angle) * size * 0.24,
      size * 0.035,
      0,
      Math.PI * 2
    );

    context.fill();
  }
}

// ==========================================
// PETAL CLUSTER
// ==========================================

function drawCluster(context, size, widthScale = 1) {
  const offsets = [
    [0, -0.45],
    [0.42, -0.1],
    [0.26, 0.4],
    [-0.26, 0.4],
    [-0.42, -0.1],
  ];

  for (const [x, y] of offsets) {
    context.save();

    context.translate(x * size, y * size);
    context.rotate(x * 0.7);

    drawPetal(
      context,
      size * 0.55,
      widthScale
    );

    context.restore();
  }
}

// ==========================================
// FRAGMENT
// ==========================================

function drawFragment(context, size) {
  context.beginPath();

  context.ellipse(
    0,
    0,
    size * 0.55,
    size * 1.25,
    0,
    0,
    Math.PI * 2
  );

  context.fill();
}

// ==========================================
// GLOW
// ==========================================

function drawGlow(context, size, color) {
  const gradient = context.createRadialGradient(
    0,
    0,
    0,
    0,
    0,
    size * 2.8
  );

  gradient.addColorStop(0, color);
  gradient.addColorStop(0.35, color);
  gradient.addColorStop(1, "rgba(255,255,255,0)");

  context.fillStyle = gradient;

  context.beginPath();
  context.arc(0, 0, size * 2.8, 0, Math.PI * 2);
  context.fill();
}

// ==========================================
// PARTICLE RENDERER
// ==========================================

export function drawSakuraParticle(context, particle) {
  const {
    x,
    y,
    size,
    opacity,
    rotation,
    color,
    type = "petal",
    widthScale = 1,
  } = particle;

  context.save();

  context.translate(x, y);
  context.rotate(rotation);

  context.globalAlpha = opacity;
  context.fillStyle = color;

  switch (type) {
    case "petal":
      drawPetal(context, size, widthScale);
      break;

    case "cluster":
      drawCluster(context, size, widthScale);
      break;

    case "fragment":
      drawFragment(context, size);
      break;

    case "glow":
      drawGlow(context, size, color);
      break;

    default:
      drawPetal(context, size, widthScale);
  }

  context.restore();
}
