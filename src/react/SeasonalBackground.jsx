
import { useEffect, useRef } from "react";

import { WinterEffect } from "../seasons/WinterEffect.js";
import { AutumnEffect } from "../seasons/AutumnEffect.js";
import { SpringEffect } from "../seasons/SpringEffect.js";
import { SummerEffect } from "../seasons/SummerEffect.js";

import {
  THEMES,
  resolveTheme,
  getThemeColors,
  getSystemTheme,
} from "../themes/theme.js";

function getSnowflakeColor(theme) {
  const resolvedTheme = resolveTheme(
    theme,
    getSystemTheme() === THEMES.DARK,
  );

  return getThemeColors(resolvedTheme).snowflake;
}

export function SeasonalBackground({
  season = "winter",
  theme = "auto",
  intensity = 50,
  speed = 1,
  wind = 0,
  maxParticles = 250,
  colors,
  leafTypes,
  particleTypes,
  paused = false,
  className = "",
  style = {},
}) {
  resolveTheme(theme);

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const effectRef = useRef(null);

  const pausedRef = useRef(paused);
  const motionReducedRef = useRef(false);
  const themeRef = useRef(theme);
  const colorsRef = useRef(colors);

  pausedRef.current = paused;
  themeRef.current = theme;
  colorsRef.current = colors;

  useEffect(() => {
    const EffectClass = {
      winter: WinterEffect,
      autumn: AutumnEffect,
      spring: SpringEffect,
      summer: SummerEffect,
    }[season];

    if (!EffectClass) {
      throw new Error(
        `Unsupported season: "${season}". Currently supported: winter, autumn, spring, summer.`,
      );
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;

    if (!canvas || !container) return;

    const effectOptions = {
      canvas,
      intensity,
      speed,
      wind,
      maxParticles,
    };

    let effect;

    if (season === "winter") {
      effect = new WinterEffect({
        ...effectOptions,
        color: getSnowflakeColor(themeRef.current),
        ...(colors ? { colors } : {}),
        ...(particleTypes ? { particleTypes } : {}),
      });
    } else if (season === "autumn") {
      effect = new AutumnEffect({
        ...effectOptions,
        ...(colors ? { colors } : {}),
        ...(leafTypes ? { leafTypes } : {}),
      });
    } else if (season === "spring") {
      effect = new SpringEffect({
        ...effectOptions,
        ...(colors ? { colors } : {}),
        ...(particleTypes ? { particleTypes } : {}),
      });
    } else {
      effect = new SummerEffect({
        ...effectOptions,
        ...(colors ? { colors } : {}),
        ...(particleTypes ? { particleTypes } : {}),
      });
    }

    effectRef.current = effect;

    const resize = () => {
      const bounds = container.getBoundingClientRect();

      if (bounds.width > 0 && bounds.height > 0) {
        effect.resize(bounds.width, bounds.height);
      }
    };

    let resizeObserver;

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
    } else {
      window.addEventListener("resize", resize);
    }

    resize();

    const motionQuery = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );

    const syncPlayback = (event) => {
      motionReducedRef.current = Boolean(
        event?.matches ?? motionQuery?.matches,
      );

      const shouldPause =
        pausedRef.current || motionReducedRef.current;

      if (shouldPause) {
        effect.pause();
      } else if (effect.isPaused) {
        effect.resume();
      } else if (!effect.isRunning) {
        effect.start();
      }
    };

    syncPlayback();

    motionQuery?.addEventListener?.("change", syncPlayback);

    const colorQuery = window.matchMedia?.(
      "(prefers-color-scheme: dark)",
    );

    const syncTheme = () => {
      if (
        season === "winter" &&
        themeRef.current === THEMES.AUTO &&
        !colorsRef.current
      ) {
        effect.setColor(getSnowflakeColor(THEMES.AUTO));
      }
    };

    colorQuery?.addEventListener?.("change", syncTheme);

    return () => {
      motionQuery?.removeEventListener?.("change", syncPlayback);
      colorQuery?.removeEventListener?.("change", syncTheme);

      resizeObserver?.disconnect();

      if (!resizeObserver) {
        window.removeEventListener("resize", resize);
      }

      effect.destroy();
      effectRef.current = null;
    };
  }, [season, maxParticles]);

  useEffect(() => {
    const effect = effectRef.current;

    if (!effect) return;

    effect.setIntensity(intensity);
    effect.setSpeed(speed);
    effect.setWind(wind);

    if (paused || motionReducedRef.current) {
      effect.pause();
    } else if (effect.isPaused) {
      effect.resume();
    } else if (!effect.isRunning) {
      effect.start();
    }
  }, [intensity, speed, wind, paused]);

  useEffect(() => {
    const effect = effectRef.current;

    if (!effect || season !== "winter") return;

    if (colors) return;

    effect.setColor(getSnowflakeColor(theme));
  }, [theme, season, colors]);

  useEffect(() => {
    const effect = effectRef.current;

    if (!effect) return;

    if (season === "winter") {
      if (colors) {
        effect.setColors(colors);
      } else {
        effect.clearColors();
        effect.setColor(getSnowflakeColor(themeRef.current));
      }

      return;
    }

    if (
      ["autumn", "spring", "summer"].includes(season) &&
      colors
    ) {
      effect.setColors(colors);
    }
  }, [colors, season]);

  useEffect(() => {
    const effect = effectRef.current;

    if (!effect || season !== "autumn" || !leafTypes) return;

    effect.setLeafTypes(leafTypes);
  }, [leafTypes, season]);

  useEffect(() => {
    const effect = effectRef.current;

    if (
      !effect ||
      !["winter", "spring", "summer"].includes(season) ||
      !particleTypes
    ) {
      return;
    }

    effect.setParticleTypes(particleTypes);
  }, [particleTypes, season]);

  return (
    <div
      ref={containerRef}
      className={className}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: -1,
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
        }}
      />
    </div>
  );
}

export default SeasonalBackground;
