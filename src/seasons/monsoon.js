
import { Particle } from "../core/Particle.js";

export const MONSOON_PARTICLE_TYPES = [
  "rain",
  "drizzle",
  "splash",
  "mist",
];

export const MONSOON_COLORS = [
  "#DCEAF4",
  "#B8D3E5",
  "#91B9D0",
  "#EAF5FC",
  "#FFFFFF",
];

function randomValue(random) {
  const value = random();

  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("random must return a number between 0 and 1");
  }

  return value;
}

function randomBetween(min, max, random) {
  return min + randomValue(random) * (max - min);
}

function validateDimensions(width, height) {
  if (!Number.isFinite(width) || width <= 0) {
    throw new RangeError("width must be a positive number");
  }

  if (!Number.isFinite(height) || height <= 0) {
    throw new RangeError("height must be a positive number");
  }
}

function validateTypes(types) {
  if (
    !Array.isArray(types) ||
    types.length === 0 ||
    types.some((type) => !MONSOON_PARTICLE_TYPES.includes(type))
  ) {
    throw new TypeError(
      "particleTypes must contain valid monsoon particle types",
    );
  }
}

function chooseType(types, random) {
  const weights = {
    rain: 72,
    drizzle: 15,
    mist: 8,
    splash: 5,
  };

  const total = types.reduce(
    (sum, type) => sum + weights[type],
    0,
  );

  let value = randomValue(random) * total;

  for (const type of ["rain", "drizzle", "mist", "splash"]) {
    if (!types.includes(type)) continue;
    value -= weights[type];

    if (value <= 0) return type;
  }

  return types[0];
}

export function createMonsoonParticle({
  width,
  height,
  random = Math.random,
  particleTypes = MONSOON_PARTICLE_TYPES,
} = {}) {
  validateDimensions(width, height);

  if (typeof random !== "function") {
    throw new TypeError("random must be a function");
  }

  validateTypes(particleTypes);

  const type = chooseType(particleTypes, random);

  const depth = randomBetween(0.35, 1, random);

  let x;
  let y;
  let size;
  let opacity;
  let motionX = 0;
  let motionY = 0;

  if (type === "rain") {
    x = randomBetween(-30, width + 30, random);
    y = randomBetween(-height, height, random);

    size = randomBetween(0.7, 1.65, random) * depth;
    opacity = randomBetween(0.24, 0.58, random) * depth;

    motionY = randomBetween(520, 1050, random) * depth;
    motionX = randomBetween(-65, 65, random) * depth;
  } else if (type === "drizzle") {
    x = randomBetween(-20, width + 20, random);
    y = randomBetween(-height, height, random);

    size = randomBetween(0.5, 0.95, random);
    opacity = randomBetween(0.12, 0.3, random);

    motionY = randomBetween(260, 480, random);
    motionX = randomBetween(-25, 25, random);
  } else if (type === "splash") {
    x = randomBetween(0, width, random);
    y = height - randomBetween(3, 15, random);

    size = randomBetween(1, 2.4, random);
    opacity = randomBetween(0.35, 0.65, random);

    motionX = randomBetween(-65, 65, random);
    motionY = -randomBetween(55, 145, random);
  } else {
    x = randomBetween(-30, width + 30, random);
    y = randomBetween(height * 0.2, height + 20, random);

    size = randomBetween(18, 48, random);
    opacity = randomBetween(0.025, 0.075, random);

    motionX = randomBetween(-12, 12, random);
    motionY = randomBetween(-5, 5, random);
  }

  // Generic engine updates must not move these particles.
  // MonsoonEffect owns their actual movement.
  const particle = new Particle({
    x,
    y,
    vx: 0,
    vy: 0,
    size,
    opacity,
    rotation: 0,
    rotationSpeed: 0,
    life: Infinity,
    maxLife: Infinity,
  });

  particle.type = type;
  particle.depth = depth;
  particle.motionX = motionX;
  particle.motionY = motionY;

  particle.age = 0;
  particle.duration =
    type === "splash"
      ? randomBetween(0.25, 0.55, random)
      : type === "mist"
        ? randomBetween(7, 14, random)
        : Infinity;

  particle.color = MONSOON_COLORS[
    Math.floor(randomValue(random) * MONSOON_COLORS.length)
  ];

  particle.baseMotionX = motionX;
  particle.baseMotionY = motionY;

  return particle;
}

function drawRain(context, particle) {
  const length =
    (particle.type === "rain" ? 17 : 9) *
    particle.depth;

  const windAngle = particle.windAngle || 0;

  context.beginPath();

  context.moveTo(particle.x, particle.y);

  context.lineTo(
    particle.x - Math.sin(windAngle) * length,
    particle.y - Math.cos(windAngle) * length,
  );

  context.lineWidth = particle.size;
  context.lineCap = "round";
  context.strokeStyle = particle.color;
  context.globalAlpha = particle.opacity;

  context.stroke();
}

function drawSplash(context, particle) {
  const progress = Math.min(
    particle.age / particle.duration,
    1,
  );

  const radius = particle.size * (1 + progress * 3.5);
  const alpha = particle.opacity * (1 - progress);

  context.globalAlpha = alpha;
  context.strokeStyle = particle.color;
  context.lineWidth = 0.8;

  // Expanding ground ripple.
  context.beginPath();
  context.ellipse(
    particle.x,
    particle.y + 3,
    radius * 1.8,
    radius * 0.45,
    0,
    0,
    Math.PI * 2,
  );
  context.stroke();

  // Tiny airborne droplet.
  if (progress < 0.65) {
    context.globalAlpha = alpha * 0.8;

    context.beginPath();
    context.arc(
      particle.x + particle.motionX * 0.025,
      particle.y - particle.size * 2,
      particle.size * 0.55,
      0,
      Math.PI * 2,
    );
    context.fillStyle = particle.color;
    context.fill();
  }
}

function drawMist(context, particle) {
  context.globalAlpha = particle.opacity;

  context.fillStyle = particle.color;

  context.beginPath();
  context.ellipse(
    particle.x,
    particle.y,
    particle.size * 1.8,
    particle.size * 0.65,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();
}

export function drawMonsoonParticle(context, particle) {
  if (!context || !particle) return;

  context.save();

  if (particle.type === "rain" || particle.type === "drizzle") {
    drawRain(context, particle);
  } else if (particle.type === "splash") {
    drawSplash(context, particle);
  } else if (particle.type === "mist") {
    drawMist(context, particle);
  }

  context.restore();
}
