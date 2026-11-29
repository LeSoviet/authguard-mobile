import { ShieldAlert } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { Meta } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { alpha, spacing } from "@/presentation/theme/tokens";

/**
 * Permanent, non-dismissible notice. It sits above the navigator so it cannot be
 * missing from any screen.
 */
export function SyntheticBanner() {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel="Demo only. Synthetic data. Letter text is sent to a third-party model."
      style={[
        styles.base,
        { backgroundColor: alpha(theme.colors.warning, 0.12), borderBottomColor: alpha(theme.colors.warning, 0.32) },
      ]}
    >
      <ShieldAlert size={14} color={theme.colors.warning} strokeWidth={1.8} />
      <Meta style={{ color: theme.colors.warning, flex: 1 }}>
        Demo only. Synthetic data. Letter text is sent to a third-party model.
      </Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
});
