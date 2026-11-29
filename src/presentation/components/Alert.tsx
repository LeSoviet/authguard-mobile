import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Body, Subtitle } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { alpha, radius, spacing } from "@/presentation/theme/tokens";

export type AlertTone = "info" | "success" | "warning" | "danger";

interface AlertProps {
  tone: AlertTone;
  title: string;
  children?: ReactNode;
  /** Action row, usually one button. */
  action?: ReactNode;
}

/** Arc alert. Danger and warning announce themselves to a screen reader. */
export function Alert({ tone, title, children, action }: AlertProps) {
  const theme = useTheme();
  const color =
    tone === "success"
      ? theme.colors.success
      : tone === "warning"
        ? theme.colors.warning
        : tone === "danger"
          ? theme.colors.danger
          : theme.colors.info;

  return (
    <View
      accessibilityRole={tone === "danger" || tone === "warning" ? "alert" : "summary"}
      style={[
        styles.base,
        { backgroundColor: alpha(color, 0.1), borderColor: alpha(color, 0.28) },
      ]}
    >
      <Subtitle style={{ color }}>{title}</Subtitle>
      {children === undefined ? null : <Body style={{ color: theme.colors.textSecondary }}>{children}</Body>}
      {action === undefined ? null : <View style={styles.action}>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.control,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  action: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
