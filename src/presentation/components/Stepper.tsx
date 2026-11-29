import { StyleSheet, View } from "react-native";

import { Body, Label } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { radius, spacing } from "@/presentation/theme/tokens";

interface StepperProps {
  steps: string[];
  /** Zero-based index of the current step. */
  current: number;
}

/** Vertical stepper for the setup flow; each step states done, now or next. */
export function Stepper({ steps, current }: StepperProps) {
  const theme = useTheme();
  return (
    <View accessibilityRole="list" style={styles.base}>
      {steps.map((step, index) => {
        const state = index < current ? "done" : index === current ? "now" : "next";
        const color =
          state === "done"
            ? theme.colors.success
            : state === "now"
              ? theme.colors.accent
              : theme.colors.borderStrong;
        return (
          <View key={step} accessibilityRole="listitem" style={styles.row}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: state === "next" ? "transparent" : color,
                  borderColor: color,
                },
              ]}
            >
              <Label style={{ color: state === "next" ? theme.colors.textMuted : theme.colors.onAccent }}>
                {index + 1}
              </Label>
            </View>
            <View style={styles.text}>
              <Body style={{ color: state === "next" ? theme.colors.textMuted : theme.colors.foreground }}>
                {step}
              </Body>
              <Label style={{ color }}>
                {state === "done" ? "Done" : state === "now" ? "Now" : "Next"}
              </Label>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    gap: spacing.md,
  },
  dot: {
    alignItems: "center",
    borderRadius: radius.pill,
    borderWidth: 1,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
