import { StyleSheet, View } from "react-native";

import { Meta } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { alpha, radius, spacing } from "@/presentation/theme/tokens";

export type BadgeTone = "neutral" | "success" | "info" | "warning" | "danger";
export type BadgeSize = "sm" | "md" | "lg";

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  size?: BadgeSize;
  dot?: boolean;
}

/** Arc badge. The label is always text, so colour is never the only signal. */
export function Badge({ label, tone = "neutral", size = "md", dot = false }: BadgeProps) {
  const theme = useTheme();
  const color =
    tone === "success"
      ? theme.colors.success
      : tone === "info"
        ? theme.colors.info
        : tone === "warning"
          ? theme.colors.warning
          : tone === "danger"
            ? theme.colors.danger
            : theme.colors.textSecondary;

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.base,
        {
          backgroundColor: alpha(color, 0.12),
          borderColor: alpha(color, 0.24),
          paddingVertical: size === "sm" ? 2 : spacing.xs,
          paddingHorizontal: size === "sm" ? spacing.sm : spacing.md,
        },
      ]}
    >
      {dot ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
      <Meta
        style={{
          color,
          fontFamily: theme.fonts.bodySemibold,
          fontSize: size === "sm" ? theme.fontSize.xs : theme.fontSize.sm,
        }}
      >
        {label}
      </Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.xs,
  },
  dot: {
    borderRadius: radius.pill,
    height: 6,
    width: 6,
  },
});
