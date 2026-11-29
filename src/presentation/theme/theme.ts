import { useEffect, useState } from "react";
import { AccessibilityInfo, useColorScheme } from "react-native";

import type { CheckOutcome } from "@/domain/entities/check";
import {
  alpha,
  fonts,
  fontSize,
  palettes,
  spacing,
  type ThemeColors,
  type ThemeName,
} from "@/presentation/theme/tokens";

export interface Theme {
  name: ThemeName;
  isDark: boolean;
  colors: ThemeColors;
  fonts: typeof fonts;
  fontSize: typeof fontSize;
  spacing: typeof spacing;
}

/** The OS theme drives the palette; there is no in-app switch. */
export function useTheme(): Theme {
  const scheme = useColorScheme();
  const name: ThemeName = scheme === "dark" ? "dark" : "light";
  return {
    name,
    isDark: name === "dark",
    colors: palettes[name],
    fonts,
    fontSize,
    spacing,
  };
}

/** Colour for a status; the label is always rendered as text next to it. */
export function outcomeColor(colors: ThemeColors, outcome: CheckOutcome): string {
  switch (outcome) {
    case "PASS":
      return colors.success;
    case "WARN":
      return colors.warning;
    case "BLOCK":
      return colors.danger;
  }
}

/** Soft background for a status surface, derived from the same token. */
export function outcomeTint(colors: ThemeColors, outcome: CheckOutcome): string {
  return alpha(outcomeColor(colors, outcome), 0.12);
}

/** Status word in plain language; never colour alone. */
export function outcomeLabel(outcome: CheckOutcome): string {
  switch (outcome) {
    case "PASS":
      return "Fits";
    case "WARN":
      return "Fits, with a warning";
    case "BLOCK":
      return "Blocked";
  }
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) {
        setReduced(enabled);
      }
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
