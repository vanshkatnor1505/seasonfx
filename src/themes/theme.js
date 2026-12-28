
export const THEMES = {
  AUTO: "auto",
  LIGHT: "light",
  DARK: "dark"
};

export const THEME_COLORS = {
  light: {
    snowflake: "#64748B"
  },

  dark: {
    snowflake: "#FFFFFF"
  }
};

export function resolveTheme(theme, systemPrefersDark = false) {
  if (!Object.values(THEMES).includes(theme)) {
    throw new RangeError(
      `Invalid theme: "${theme}". Expected auto, light or dark.`
    );
  }

  if (theme === THEMES.AUTO) {
    return systemPrefersDark ? THEMES.DARK : THEMES.LIGHT;
  }

  return theme;
}

export function getThemeColors(theme) {
  if (theme !== THEMES.LIGHT && theme !== THEMES.DARK) {
    throw new RangeError(
      `Invalid resolved theme: "${theme}". Expected light or dark.`
    );
  }

  return THEME_COLORS[theme];
}

export function getSystemTheme() {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return THEMES.LIGHT;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? THEMES.DARK
    : THEMES.LIGHT;
}
