
export { Particle } from "./core/Particle.js";
export { ParticleEngine } from "./core/ParticleEngine.js";
export { AnimationLoop } from "./core/AnimationLoop.js";
export { CanvasRenderer } from "./core/CanvasRenderer.js";
export { ParticleSystem } from "./core/ParticleSystem.js";

// Winter
export {
  WINTER_COLORS,
  WINTER_PARTICLE_TYPES,
  createSnowflake,
  drawSnowflake,
} from "./seasons/winter.js";

export { WinterEffect } from "./seasons/WinterEffect.js";

// Snow Accumulation
export { SnowAccumulator } from "./seasons/SnowAccumulator.js";
export { SnowRenderer } from "./seasons/SnowRenderer.js";
export {
  SnowRegistry,
  snowRegistry,
} from "./seasons/SnowRegistry.js";

// Autumn
export {
  AUTUMN_COLORS,
  AUTUMN_LEAF_TYPES,
  createAutumnLeaf,
  drawAutumnLeaf,
} from "./seasons/autumn.js";
export { AutumnEffect } from "./seasons/AutumnEffect.js";

// Spring
export {
  SPRING_COLORS,
  SPRING_PARTICLE_TYPES,
  createSpringParticle,
  drawSpringParticle,
} from "./seasons/spring.js";
export { SpringEffect } from "./seasons/SpringEffect.js";

// Summer
export {
  SUMMER_COLORS,
  SUMMER_PARTICLE_TYPES,
  createSummerParticle,
  drawSummerParticle,
} from "./seasons/summer.js";
export { SummerEffect } from "./seasons/SummerEffect.js";

// Themes
export {
  THEMES,
  THEME_COLORS,
  resolveTheme,
  getThemeColors,
  getSystemTheme,
} from "./themes/theme.js";

// React
export { SeasonalBackground } from "./react/SeasonalBackground.jsx";
export { SnowSurface } from "./react/SnowSurface.jsx";
