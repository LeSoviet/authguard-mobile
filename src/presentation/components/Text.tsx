import type { ReactNode } from "react";
import { Text, type TextProps } from "react-native";

import { useTheme } from "@/presentation/theme/theme";

type Props = TextProps & { children?: ReactNode };

/** Display type: Geist 500, tight tracking, 1.1 line height. */
export function Display({ style, ...props }: Props) {
  const theme = useTheme();
  return (
    <Text
      {...props}
      accessible
      style={[
        {
          fontFamily: theme.fonts.display,
          fontSize: theme.fontSize.xxxl,
          lineHeight: Math.round(theme.fontSize.xxxl * 1.15),
          letterSpacing: -0.6,
          color: theme.colors.foreground,
        },
        style,
      ]}
    />
  );
}

export function Title({ style, ...props }: Props) {
  const theme = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: theme.fonts.display,
          fontSize: theme.fontSize.lg,
          lineHeight: Math.round(theme.fontSize.lg * 1.2),
          letterSpacing: -0.4,
          color: theme.colors.foreground,
        },
        style,
      ]}
    />
  );
}

export function Subtitle({ style, ...props }: Props) {
  const theme = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: theme.fonts.bodyMedium,
          fontSize: theme.fontSize.md,
          lineHeight: Math.round(theme.fontSize.md * 1.4),
          letterSpacing: -0.1,
          color: theme.colors.foreground,
        },
        style,
      ]}
    />
  );
}

export function Body({ style, ...props }: Props) {
  const theme = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: theme.fonts.body,
          fontSize: theme.fontSize.base,
          lineHeight: Math.round(theme.fontSize.base * 1.5),
          letterSpacing: -0.1,
          color: theme.colors.textSecondary,
        },
        style,
      ]}
    />
  );
}

export function Label({ style, ...props }: Props) {
  const theme = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: theme.fonts.bodySemibold,
          fontSize: theme.fontSize.sm,
          lineHeight: Math.round(theme.fontSize.sm * 1.4),
          letterSpacing: 0.1,
          color: theme.colors.textMuted,
        },
        style,
      ]}
    />
  );
}

/** Rule ids and other technical detail: small and muted on purpose. */
export function Meta({ style, ...props }: Props) {
  const theme = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: theme.fonts.body,
          fontSize: theme.fontSize.xs,
          lineHeight: Math.round(theme.fontSize.xs * 1.5),
          color: theme.colors.textMuted,
        },
        style,
      ]}
    />
  );
}
