/**
 * Arc UI tokens converted to sRGB hex once.
 *
 * React Native cannot parse `oklch`, so this file is the only place that holds a
 * colour literal. Components read semantic names from the theme hook.
 */

export const palettes = {
  light: {
    background: "#ffffff",
    surface: "#ffffff",
    surfaceRaised: "#ffffff",
    surfaceMuted: "#f8f8f8",
    foreground: "#0b0b0b",
    textSecondary: "#585858",
    textMuted: "#7d7d7d",
    border: "#e9e9e9",
    borderStrong: "#c4c4c4",
    accent: "#0562ef",
    accentStrong: "#074db7",
    onAccent: "#ffffff",
    success: "#00774d",
    warning: "#9f6202",
    danger: "#bb2c54",
    info: "#136d9e",
    shadow: "#0b0b0b",
  },
  dark: {
    background: "#141414",
    surface: "#191919",
    surfaceRaised: "#1f1f1f",
    surfaceMuted: "#242424",
    foreground: "#f2f2f2",
    textSecondary: "#b4b4b4",
    textMuted: "#8c8c8c",
    border: "#2b2b2b",
    borderStrong: "#484848",
    accent: "#6ba3ff",
    accentStrong: "#a4c7ff",
    onAccent: "#0b0b0b",
    success: "#55d69f",
    warning: "#f2bd68",
    danger: "#f0738f",
    info: "#7cc4f0",
    shadow: "#000000",
  },
} as const;

export type ThemeName = keyof typeof palettes;
export type ThemeColors = { [Key in keyof (typeof palettes)["light"]]: string };

/** 4-based spacing scale from the Arc spec. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  control: 14,
  panel: 20,
  surface: 24,
  pill: 9999,
} as const;

/** Compact type scale: 12 / 13 / 15 / 17 / 20 / 22 / 28 / 34 / 40. */
export const fontSize = {
  xs: 12,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 22,
  xxl: 28,
  xxxl: 34,
  huge: 40,
} as const;

export const controlHeight = { sm: 32, md: 40, lg: 44 } as const;

/** Minimum touch target on both platforms. */
export const touchTarget = 44;

export const fonts = {
  display: "Geist_500Medium",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemibold: "Inter_600SemiBold",
} as const;

/** Motion durations from the Arc spec; screens honour the OS reduced-motion flag. */
export const motion = {
  instant: 100,
  fast: 150,
  standard: 200,
  considered: 360,
  spring: 440,
} as const;

/**
 * Convert a token hex to `rgba()` for tints and shadows. Kept here so components
 * never build a colour string from raw digits.
 */
export function alpha(hex: string, opacity: number): string {
  const value = hex.replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

/**
 * Solid colour between two tokens (0 = background, 1 = foreground). Solid tints
 * avoid Android elevation shadows bleeding through a translucent card.
 */
export function blend(foreground: string, background: string, amount: number): string {
  const channel = (hex: string, offset: number): number =>
    Number.parseInt(hex.replace("#", "").slice(offset, offset + 2), 16);
  const ratio = Math.min(1, Math.max(0, amount));
  const mix = (offset: number): string => {
    const value = Math.round(
      channel(foreground, offset) * ratio + channel(background, offset) * (1 - ratio),
    );
    return value.toString(16).padStart(2, "0");
  };
  return `#${mix(0)}${mix(2)}${mix(4)}`;
}
