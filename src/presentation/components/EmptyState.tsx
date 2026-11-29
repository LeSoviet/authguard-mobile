import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Body, Title } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { radius, spacing } from "@/presentation/theme/tokens";

interface EmptyStateProps {
  title: string;
  message: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, message, icon, action }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.base,
        { backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.border },
      ]}
    >
      {icon}
      <Title style={{ textAlign: "center" }}>{title}</Title>
      <Body style={{ textAlign: "center" }}>{message}</Body>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    borderRadius: radius.panel,
    borderStyle: "dashed",
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.xl,
  },
});
