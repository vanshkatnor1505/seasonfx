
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

const OMITTED_LEAF_TYPES = Symbol("omitted leaf types");

function validateLeafTypes(leafTypes) {
  if (
    !Array.isArray(leafTypes) ||
    leafTypes.length === 0 ||
    leafTypes.some((type) => !AUTUMN_LEAF_TYPES.includes(type))
  ) {
    throw new TypeError(
      `leafTypes must contain valid types: ${AUTUMN_LEAF_TYPES.join(", ")}`
    );
  }
}

export function createAutumnLeaf(options = {}) {
  const {
    width,
    height,
    random = Math.random,
  } = options;
  const leafTypes = Object.hasOwn(options, "leafTypes")
    ? options.leafTypes
    : OMITTED_LEAF_TYPES;
  if (!Number.isFinite(width) || width <= 0) {
    throw new RangeError("width must be a positive number");
  }

  if (!Number.isFinite(height) || height <= 0) {
    throw new RangeError("height must be a positive number");
  }

  if (typeof random !== "function") {
    throw new TypeError("random must be a function");
  }

  const types =
    leafTypes === OMITTED_LEAF_TYPES
      ? AUTUMN_LEAF_TYPES
      : leafTypes;

  validateLeafTypes(types);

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
    types[
      Math.floor(random() * types.length)
    ];

  // Individual variation for more organic movement.
  particle.flutterPhase = random() * Math.PI * 2;
  particle.flutterSpeed = 0.7 + random() * 1.3;
  particle.depth = 0.65 + random() * 0.35;

  return particle;
}

// --------------------------------------------------
// LEAF SHAPES
// --------------------------------------------------

function drawMapleLeaf(context, size) {
  const s = size;

  context.beginPath();
  context.moveTo(0, -s);

  context.bezierCurveTo(
    s * 0.12, -s * 0.72,
    s * 0.35, -s * 0.75,
    s * 0.55, -s * 0.88
  );

  context.lineTo(s * 0.48, -s * 0.48);
  context.lineTo(s * 0.95, -s * 0.62);
  context.lineTo(s * 0.72, -s * 0.18);
  context.lineTo(s, -s * 0.08);
  context.lineTo(s * 0.48, s * 0.16);
  context.lineTo(s * 0.63, s * 0.72);
  context.lineTo(s * 0.15, s * 0.48);
  context.lineTo(0, s);

  context.lineTo(-s * 0.15, s * 0.48);
  context.lineTo(-s * 0.63, s * 0.72);
  context.lineTo(-s * 0.48, s * 0.16);
  context.lineTo(-s, -s * 0.08);
  context.lineTo(-s * 0.72, -s * 0.18);
  context.lineTo(-s * 0.95, -s * 0.62);
  context.lineTo(-s * 0.48, -s * 0.48);
  context.lineTo(-s * 0.55, -s * 0.88);

  context.bezierCurveTo(
    -s * 0.35, -s * 0.75,
    -s * 0.12, -s * 0.72,
    0, -s
  );

  context.closePath();
}

function drawOakLeaf(context, size) {
  const s = size;

  context.beginPath();
  context.moveTo(0, -s);

  context.bezierCurveTo(
    s * 0.28, -s * 0.82,
    s * 0.55, -s * 0.98,
    s * 0.48, -s * 0.58
  );

  context.bezierCurveTo(
    s * 1.05, -s * 0.55,
    s * 0.82, -s * 0.12,
    s * 0.48, -s * 0.08
  );

  context.bezierCurveTo(
    s * 1.02, s * 0.18,
    s * 0.65, s * 0.48,
    s * 0.32, s * 0.42
  );

  context.bezierCurveTo(
    s * 0.48, s * 0.9,
    s * 0.12, s,
    0, s
  );

  context.bezierCurveTo(
    -s * 0.12, s,
    -s * 0.48, s * 0.9,
    -s * 0.32, s * 0.42
  );

  context.bezierCurveTo(
    -s * 0.65, s * 0.48,
    -s * 1.02, s * 0.18,
    -s * 0.48, -s * 0.08
  );

  context.bezierCurveTo(
    -s * 0.82, -s * 0.12,
    -s * 1.05, -s * 0.55,
    -s * 0.48, -s * 0.58
  );

  context.bezierCurveTo(
    -s * 0.55, -s * 0.98,
    -s * 0.28, -s * 0.82,
    0, -s
  );

  context.closePath();
}

function drawBirchLeaf(context, size) {
  const s = size;

  context.beginPath();
  context.moveTo(0, -s);

  context.bezierCurveTo(
    s * 0.42, -s * 0.75,
    s * 0.72, -s * 0.28,
    s * 0.58, s * 0.15
  );

  context.bezierCurveTo(
    s * 0.48, s * 0.55,
    s * 0.18, s * 0.88,
    0, s
  );

  context.bezierCurveTo(
    -s * 0.18, s * 0.88,
    -s * 0.48, s * 0.55,
    -s * 0.58, s * 0.15
  );

  context.bezierCurveTo(
    -s * 0.72, -s * 0.28,
    -s * 0.42, -s * 0.75,
    0, -s
  );

  context.closePath();
}

function drawGinkgoLeaf(context, size) {
  const s = size;

  context.beginPath();
  context.moveTo(0, s * 0.9);

  context.bezierCurveTo(
    -s * 0.2, s * 0.45,
    -s * 0.95, s * 0.08,
    -s * 0.88, -s * 0.52
  );

  context.bezierCurveTo(
    -s * 0.72, -s * 1.08,
    -s * 0.2, -s * 0.88,
    0, -s * 0.5
  );

  context.bezierCurveTo(
    s * 0.2, -s * 0.88,
    s * 0.72, -s * 1.08,
    s * 0.88, -s * 0.52
  );

  context.bezierCurveTo(
    s * 0.95, s * 0.08,
    s * 0.2, s * 0.45,
    0, s * 0.9
  );

  context.closePath();
}

function drawClassicLeaf(context, size) {
  const s = size;

  context.beginPath();
  context.moveTo(0, -s);

  context.bezierCurveTo(
    s * 0.48, -s * 0.75,
    s * 0.92, -s * 0.1,
    s * 0.55, s * 0.55
  );

  context.quadraticCurveTo(
    s * 0.25, s * 0.92,
    0, s
  );

  context.quadraticCurveTo(
    -s * 0.25, s * 0.92,
    -s * 0.55, s * 0.55
  );

  context.bezierCurveTo(
    -s * 0.92, -s * 0.1,
    -s * 0.48, -s * 0.75,
    0, -s
  );

  context.closePath();
}

// --------------------------------------------------
// VEIN DETAILS
// --------------------------------------------------

function drawLeafVeins(context, size, leafType) {
  const s = size;

  context.strokeStyle = "rgba(75, 35, 12, 0.48)";
  context.lineWidth = Math.max(0.35, s * 0.025);
  context.lineCap = "round";

  // Central vein.
  context.beginPath();
  context.moveTo(0, -s * 0.86);
  context.quadraticCurveTo(
    s * 0.035,
    0,
    0,
    s * 0.84
  );
  context.stroke();

  if (leafType === "ginkgo") {
    // Fan-shaped veins.
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;

      context.beginPath();
      context.moveTo(0, s * 0.72);
      context.quadraticCurveTo(
        i * s * 0.12,
        -s * 0.05,
        i * s * 0.17,
        -s * 0.55
      );
      context.stroke();
    }
  } else {
    // Branching veins.
    const levels = [0.48, 0.12, -0.25, -0.58];

    for (const level of levels) {
      const y = level * s;
      const direction = level > 0 ? -1 : 1;
      const length = s * (0.28 + Math.abs(level) * 0.16);

      for (const side of [-1, 1]) {
        context.beginPath();
        context.moveTo(0, y);

        context.quadraticCurveTo(
          side * length * 0.45,
          y + direction * s * 0.08,
          side * length,
          y + direction * s * 0.18
        );

        context.stroke();
      }
    }
  }

}

// --------------------------------------------------
// DRAWING
// --------------------------------------------------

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
    context.save();

    try {
      context.translate(x, y);
      context.rotate(rotation);

      // Subtle width variation gives leaves a less uniform appearance.
      const widthScale = particle.widthScale ?? 0.85;

      context.scale(widthScale, 1);

      context.globalAlpha = opacity;

      // Soft directional shading.
      const gradient = context.createLinearGradient(
        -size,
        -size * 0.4,
        size,
        size * 0.5
      );

      gradient.addColorStop(0, color);
      gradient.addColorStop(0.48, color);
      gradient.addColorStop(1, "#78350F");

      context.fillStyle = gradient;
      context.strokeStyle = "rgba(85, 40, 12, 0.45)";
      context.lineWidth = Math.max(0.4, size * 0.035);
      context.lineJoin = "round";
      context.lineCap = "round";

      // Leaf body.
      drawShape(context, size);
      context.fill();
      context.stroke();

      // Veins.
      drawLeafVeins(context, size, leafType);

      // Soft highlight along one side of the central vein.
      context.strokeStyle = "rgba(255, 235, 180, 0.28)";
      context.lineWidth = Math.max(0.3, size * 0.018);

      context.beginPath();
      context.moveTo(-size * 0.035, -size * 0.55);
      context.quadraticCurveTo(
        -size * 0.1,
        0,
        -size * 0.025,
        size * 0.55
      );
      context.stroke();
    } finally {
      context.restore();
    }
  } finally {
    context.restore();
  }
}
