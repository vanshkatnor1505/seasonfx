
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

// Spring Garden
export { SpringGarden } from "./seasons/SpringGarden.js";
export {
  ButterflyEffect,
  BUTTERFLY_COLORS,
} from "./seasons/ButterflyEffect.js";
export { SpringRenderer } from "./seasons/SpringRenderer.js";

// Summer
export {
  SUMMER_COLORS,
  SUMMER_PARTICLE_TYPES,
  createSummerParticle,
  drawSummerParticle,
} from "./seasons/summer.js";

export { SummerEffect } from "./seasons/SummerEffect.js";

// Sakura Fall
export {
  SAKURA_COLORS,
  SAKURA_PARTICLE_TYPES,
  createSakuraParticle,
  drawSakuraParticle,
} from "./seasons/sakura.js";

export { SakuraEffect } from "./seasons/SakuraEffect.js";

// Monsoon
export {
  MONSOON_COLORS,
  MONSOON_PARTICLE_TYPES,
  createMonsoonParticle,
  drawMonsoonParticle,
} from "./seasons/monsoon.js";

export { MonsoonEffect } from "./seasons/MonsoonEffect.js";

// Monsoon Surface Impacts
export { MonsoonRegistry, monsoonRegistry } from "./seasons/MonsoonRegistry.js";
export { MonsoonSurfaceRenderer } from "./seasons/MonsoonSurfaceRenderer.js";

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
export { SpringSurface } from "./react/SpringSurface.jsx";
export { MonsoonSurface } from "./react/MonsoonSurface.jsx";
export { AutumnSurface } from "./react/AutumnSurface.jsx";