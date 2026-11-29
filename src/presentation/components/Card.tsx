import type { ReactNode } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";

import { useTheme } from "@/presentation/theme/theme";
import { radius, spacing } from "@/presentation/theme/tokens";

interface CardProps extends ViewProps {
  children: ReactNode;
  /** Raised cards get the Arc resting shadow; inset cards stay flat. */
  raised?: boolean;
  muted?: boolean;
}

export function Card({ children, raised = true, muted = false, style, ...rest }: CardProps) {
  const theme = useTheme();
  return (
    <View
      {...rest}
      style={[
        styles.base,
        {
          backgroundColor: muted ? theme.colors.surfaceMuted : theme.colors.surface,
          borderColor: theme.colors.border,
          shadowColor: theme.colors.shadow,
        },
        raised ? styles.raised : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.panel,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  raised: {
    elevation: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
});
