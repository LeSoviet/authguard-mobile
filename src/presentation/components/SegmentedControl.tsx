import { Pressable, StyleSheet, View } from "react-native";

import { Body } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { radius, spacing, touchTarget } from "@/presentation/theme/tokens";

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
  accessibilityLabel?: string;
}

interface SegmentedControlProps<T extends string | number> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}

/** Arc segmented control: used for durations and short exclusive choices. */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.base, { backgroundColor: theme.colors.surfaceMuted }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              {
                backgroundColor: selected ? theme.colors.surface : "transparent",
                borderColor: selected ? theme.colors.border : "transparent",
              },
            ]}
          >
            <Body
              style={{
                color: selected ? theme.colors.foreground : theme.colors.textSecondary,
                fontFamily: selected ? theme.fonts.bodySemibold : theme.fonts.body,
                textAlign: "center",
              }}
            >
              {option.label}
            </Body>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.control,
    flexDirection: "row",
    gap: 2,
    padding: 3,
  },
  segment: {
    alignItems: "center",
    borderRadius: radius.control - 3,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: touchTarget - 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
});
