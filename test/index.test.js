
import { describe, it, expect } from "vitest";

import * as SeasonFX from "../src/index.js";

describe("SeasonFX public exports", () => {
  describe("core exports", () => {
    it("exports the particle engine classes", () => {
      expect(SeasonFX.Particle).toBeTypeOf("function");
      expect(SeasonFX.ParticleEngine).toBeTypeOf("function");
      expect(SeasonFX.AnimationLoop).toBeTypeOf("function");
      expect(SeasonFX.CanvasRenderer).toBeTypeOf("function");
      expect(SeasonFX.ParticleSystem).toBeTypeOf("function");
    });
  });

  describe("winter exports", () => {
    it("exports winter constants and functions", () => {
      expect(SeasonFX.WINTER_COLORS).toBeInstanceOf(Array);
      expect(SeasonFX.WINTER_PARTICLE_TYPES).toBeInstanceOf(Array);
      expect(SeasonFX.createSnowflake).toBeTypeOf("function");
      expect(SeasonFX.drawSnowflake).toBeTypeOf("function");
    });

    it("exports WinterEffect", () => {
      expect(SeasonFX.WinterEffect).toBeTypeOf("function");
    });
  });

  describe("snow accumulation exports", () => {
    it("exports snow accumulation classes and registry", () => {
      expect(SeasonFX.SnowAccumulator).toBeTypeOf("function");
      expect(SeasonFX.SnowRenderer).toBeTypeOf("function");
      expect(SeasonFX.SnowRegistry).toBeTypeOf("function");
      expect(SeasonFX.snowRegistry).toBeDefined();
    });
  });

  describe("autumn exports", () => {
    it("exports autumn constants and functions", () => {
      expect(SeasonFX.AUTUMN_COLORS).toBeInstanceOf(Array);
      expect(SeasonFX.AUTUMN_LEAF_TYPES).toBeInstanceOf(Array);
      expect(SeasonFX.createAutumnLeaf).toBeTypeOf("function");
      expect(SeasonFX.drawAutumnLeaf).toBeTypeOf("function");
    });

    it("exports AutumnEffect", () => {
      expect(SeasonFX.AutumnEffect).toBeTypeOf("function");
    });
  });

  describe("spring exports", () => {
    it("exports spring constants and functions", () => {
      expect(SeasonFX.SPRING_COLORS).toBeInstanceOf(Array);
      expect(SeasonFX.SPRING_PARTICLE_TYPES).toBeInstanceOf(Array);
      expect(SeasonFX.createSpringParticle).toBeTypeOf("function");
      expect(SeasonFX.drawSpringParticle).toBeTypeOf("function");
    });

    it("exports spring garden and rendering classes", () => {
      expect(SeasonFX.SpringEffect).toBeTypeOf("function");
      expect(SeasonFX.SpringGarden).toBeTypeOf("function");
      expect(SeasonFX.ButterflyEffect).toBeTypeOf("function");
      expect(SeasonFX.SpringRenderer).toBeTypeOf("function");
      expect(SeasonFX.BUTTERFLY_COLORS).toBeInstanceOf(Array);
    });
  });

  describe("summer exports", () => {
    it("exports summer constants and functions", () => {
      expect(SeasonFX.SUMMER_COLORS).toBeInstanceOf(Array);
      expect(SeasonFX.SUMMER_PARTICLE_TYPES).toBeInstanceOf(Array);
      expect(SeasonFX.createSummerParticle).toBeTypeOf("function");
      expect(SeasonFX.drawSummerParticle).toBeTypeOf("function");
    });

    it("exports SummerEffect", () => {
      expect(SeasonFX.SummerEffect).toBeTypeOf("function");
    });
  });

  describe("sakura exports", () => {
    it("exports sakura constants and functions", () => {
      expect(SeasonFX.SAKURA_COLORS).toBeInstanceOf(Array);
      expect(SeasonFX.SAKURA_PARTICLE_TYPES).toBeInstanceOf(Array);
      expect(SeasonFX.createSakuraParticle).toBeTypeOf("function");
      expect(SeasonFX.drawSakuraParticle).toBeTypeOf("function");
    });

    it("exports SakuraEffect", () => {
      expect(SeasonFX.SakuraEffect).toBeTypeOf("function");
    });
  });

  describe("monsoon exports", () => {
    it("exports monsoon constants and functions", () => {
      expect(SeasonFX.MONSOON_COLORS).toBeInstanceOf(Array);
      expect(SeasonFX.MONSOON_PARTICLE_TYPES).toBeInstanceOf(Array);
      expect(SeasonFX.createMonsoonParticle).toBeTypeOf("function");
      expect(SeasonFX.drawMonsoonParticle).toBeTypeOf("function");
    });

    it("exports monsoon effects and surface registry", () => {
      expect(SeasonFX.MonsoonEffect).toBeTypeOf("function");
      expect(SeasonFX.MonsoonRegistry).toBeTypeOf("function");
      expect(SeasonFX.monsoonRegistry).toBeDefined();
      expect(SeasonFX.MonsoonSurfaceRenderer).toBeTypeOf("function");
    });
  });

  describe("theme exports", () => {
    it("exports theme constants and helpers", () => {
      expect(SeasonFX.THEMES).toBeDefined();
      expect(SeasonFX.THEME_COLORS).toBeDefined();
      expect(SeasonFX.resolveTheme).toBeTypeOf("function");
      expect(SeasonFX.getThemeColors).toBeTypeOf("function");
      expect(SeasonFX.getSystemTheme).toBeTypeOf("function");
    });
  });

  describe("React exports", () => {
    it("exports the React components", () => {
      expect(SeasonFX.SeasonalBackground).toBeDefined();
      expect(SeasonFX.SnowSurface).toBeDefined();
      expect(SeasonFX.SpringSurface).toBeDefined();
      expect(SeasonFX.MonsoonSurface).toBeDefined();
      expect(SeasonFX.AutumnSurface).toBeDefined();
    });
  });
});
