
export { Particle } from "./core/Particle.js";
export { ParticleEngine } from "./core/ParticleEngine.js";
export { AnimationLoop } from "./core/AnimationLoop.js";
export { CanvasRenderer } from "./core/CanvasRenderer.js";
export { ParticleSystem } from "./core/ParticleSystem.js";

export { createSnowflake, drawSnowflake } from "./seasons/winter.js";
export { WinterEffect } from "./seasons/WinterEffect.js";

export {
  AUTUMN_COLORS,
  AUTUMN_LEAF_TYPES,
  createAutumnLeaf,
  drawAutumnLeaf
} from "./seasons/autumn.js";

export { AutumnEffect } from "./seasons/AutumnEffect.js";

export { THEMES, THEME_COLORS, resolveTheme, getThemeColors, getSystemTheme } from "./themes/theme.js";

export { SeasonalBackground } from "./react/SeasonalBackground.jsx";
