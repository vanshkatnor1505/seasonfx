
import { Particle } from "../core/Particle.js";

export const AUTUMN_COLORS = [
  "#D97706",
  "#EA580C",
  "#DC2626",
  "#B45309",
  "#CA8A04"
];

export const AUTUMN_LEAF_TYPES = [
  "maple",
  "oak",
  "birch",
  "ginkgo",
  "classic"
];

function validateLeafTypes(leafTypes) {
  if (
    !Array.isArray(leafTypes) ||
    leafTypes.length === 0 ||
    leafTypes.some(
      (type) => !AUTUMN_LEAF_TYPES.includes(type)
    )
  ) {
    throw new TypeError(
      `leafTypes must contain valid types: ${AUTUMN_LEAF_TYPES.join(", ")}`
    );
  }
}

export function createAutumnLeaf({
  width,
  height,
  random = Math.random,
  leafTypes = AUTUMN_LEAF_TYPES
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

  validateLeafTypes(leafTypes);

  const particle = new Particle({
    x: random() * width,
    y: random() * height,
    vx: (random() - 0.5) * 35,
    vy: 25 + random() * 45,
    size: 7 + random() * 10,
    opacity: 0.65 + random() * 0.35,
    rotation: random() * Math.PI * 2,
    rotationSpeed: (random() - 0.5) * 2
  });

  particle.color =
    AUTUMN_COLORS[
      Math.floor(random() * AUTUMN_COLORS.length)
    ];

  particle.leafType =
    leafTypes[
      Math.floor(random() * leafTypes.length)
    ];

  return particle;
}

function drawMapleLeaf(context, size) {
  const points = [
    [0, -1],
    [0.22, -0.48],
    [0.72, -0.78],
    [0.62, -0.24],
    [1, -0.12],
    [0.48, 0.22],
    [0.62, 0.75],
    [0.12, 0.52],
    [0, 1],
    [-0.12, 0.52],
    [-0.62, 0.75],
    [-0.48, 0.22],
    [-1, -0.12],
    [-0.62, -0.24],
    [-0.72, -0.78],
    [-0.22, -0.48]
  ];

  context.beginPath();
  context.moveTo(points[0][0] * size, points[0][1] * size);

  for (let i = 1; i < points.length; i++) {
    context.lineTo(
      points[i][0] * size,
      points[i][1] * size
    );
  }

  context.closePath();
  context.fill();

  context.beginPath();
  context.moveTo(0, -size * 0.85);
  context.lineTo(0, size * 0.85);
  context.stroke();
}

function drawOakLeaf(context, size) {
  context.beginPath();
  context.moveTo(0, -size);

  context.bezierCurveTo(
    size * 0.2, -size * 0.65,
    size * 0.95, -size * 0.9,
    size * 0.7, -size * 0.35
  );

  context.bezierCurveTo(
    size * 1.1, -size * 0.1,
    size * 0.85, size * 0.25,
    size * 0.45, size * 0.3
  );

  context.bezierCurveTo(
    size * 0.55, size * 0.85,
    size * 0.1, size,
    0, size
  );

  context.bezierCurveTo(
    -size * 0.1, size,
    -size * 0.55, size * 0.85,
    -size * 0.45, size * 0.3
  );

  context.bezierCurveTo(
    -size * 0.85, size * 0.25,
    -size * 1.1, -size * 0.1,
    -size * 0.7, -size * 0.35
  );

  context.bezierCurveTo(
    -size * 0.95, -size * 0.9,
    -size * 0.2, -size * 0.65,
    0, -size
  );

  context.fill();

  context.beginPath();
  context.moveTo(0, -size * 0.85);
  context.lineTo(0, size * 0.85);
  context.stroke();
}

function drawBirchLeaf(context, size) {
  const steps = 20;

  context.beginPath();

  for (let i = 0; i <= steps; i++) {
    const angle = -Math.PI / 2 + (Math.PI * i) / steps;
    const radius = i % 2 === 0 ? size : size * 0.88;

    context.lineTo(
      Math.cos(angle) * radius * 0.65,
      Math.sin(angle) * radius
    );
  }

  for (let i = steps; i >= 0; i--) {
    const angle = -Math.PI / 2 + (Math.PI * i) / steps;
    const radius = i % 2 === 0 ? size : size * 0.88;

    context.lineTo(
      -Math.cos(angle) * radius * 0.65,
      Math.sin(angle) * radius
    );
  }

  context.closePath();
  context.fill();

  context.beginPath();
  context.moveTo(0, -size * 0.85);
  context.lineTo(0, size * 0.9);
  context.stroke();
}

function drawGinkgoLeaf(context, size) {
  context.beginPath();
  context.moveTo(0, size * 0.8);

  context.bezierCurveTo(
    -size * 0.15, size * 0.2,
    -size, -size * 0.15,
    -size * 0.95, -size * 0.55
  );

  context.bezierCurveTo(
    -size * 0.65, -size * 1.05,
    -size * 0.2, -size * 0.85,
    0, -size * 0.5
  );

  context.bezierCurveTo(
    size * 0.2, -size * 0.85,
    size * 0.65, -size * 1.05,
    size * 0.95, -size * 0.55
  );

  context.bezierCurveTo(
    size, -size * 0.15,
    size * 0.15, size * 0.2,
    0, size * 0.8
  );

  context.fill();

  context.beginPath();

  for (let i = -3; i <= 3; i++) {
    context.moveTo(0, size * 0.75);
    context.lineTo(i * size * 0.22, -size * 0.65);
  }

  context.stroke();
}

function drawClassicLeaf(context, size) {
  context.beginPath();

  context.moveTo(0, -size);

  context.bezierCurveTo(
    size * 0.9,
    -size * 0.7,
    size,
    size * 0.3,
    0,
    size
  );

  context.bezierCurveTo(
    -size,
    size * 0.3,
    -size * 0.9,
    -size * 0.7,
    0,
    -size
  );

  context.fill();

  context.beginPath();
  context.moveTo(0, -size * 0.8);
  context.lineTo(0, size * 0.85);
  context.stroke();
}

const LEAF_DRAWERS = {
  maple: drawMapleLeaf,
  oak: drawOakLeaf,
  birch: drawBirchLeaf,
  ginkgo: drawGinkgoLeaf,
  classic: drawClassicLeaf
};

export function drawAutumnLeaf(context, particle) {
  const {
    x,
    y,
    size,
    opacity,
    rotation,
    color,
    leafType = "classic"
  } = particle;

  const drawShape = LEAF_DRAWERS[leafType];

  if (!drawShape) {
    throw new RangeError(`Unsupported leaf type: "${leafType}"`);
  }

  context.save();

  try {
    context.translate(x, y);
    context.rotate(rotation);

    context.globalAlpha = opacity;
    context.fillStyle = color;
    context.strokeStyle = "#78350F";
    context.lineWidth = Math.max(0.6, size * 0.08);
    context.lineCap = "round";
    context.lineJoin = "round";

    drawShape(context, size);
  } finally {
    context.restore();
  }
}
