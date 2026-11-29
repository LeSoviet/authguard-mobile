import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
} from "react-native";

import { Body } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { controlHeight, radius, spacing, touchTarget } from "@/presentation/theme/tokens";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

/** Arc button: four variants, three heights, an explicit loading state. */
export function Button({
  label,
  variant = "primary",
  size = "lg",
  loading = false,
  fullWidth = false,
  disabled = false,
  accessibilityState,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled || loading;

  const background =
    variant === "primary"
      ? theme.colors.accent
      : variant === "danger"
        ? theme.colors.danger
        : variant === "secondary"
          ? theme.colors.surfaceMuted
          : "transparent";
  const textColor =
    variant === "primary"
      ? theme.colors.onAccent
      : variant === "danger"
        ? theme.colors.onAccent
        : variant === "secondary"
          ? theme.colors.foreground
          : theme.colors.accent;
  const borderColor =
    variant === "secondary" ? theme.colors.border : variant === "ghost" ? "transparent" : background;

  return (
    <Pressable
      {...rest}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading, ...accessibilityState }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: Math.max(touchTarget, controlHeight[size]),
          paddingHorizontal: size === "sm" ? spacing.md : spacing.xl,
          backgroundColor: background,
          borderColor,
          opacity: isDisabled ? 0.45 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        fullWidth ? styles.fullWidth : null,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : null}
        <Body
          style={{
            color: textColor,
            fontFamily: theme.fonts.bodySemibold,
            fontSize: size === "sm" ? theme.fontSize.sm : theme.fontSize.base,
            textAlign: "center",
          }}
        >
          {label}
        </Body>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    borderRadius: radius.control,
    borderWidth: 1,
    justifyContent: "center",
    paddingVertical: spacing.md,
  },
  fullWidth: {
    alignSelf: "stretch",
  },
  content: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
  },
});
