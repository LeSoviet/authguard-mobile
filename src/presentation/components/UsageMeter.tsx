import { StyleSheet, View } from "react-native";

import { Body, Meta } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { radius, spacing } from "@/presentation/theme/tokens";

interface UsageMeterProps {
  used: number;
  total: number;
  /** Optional small print next to the count. */
  caption?: string;
}

/** Plan quota from `GET /api/me`; the label carries the meaning, not the bar. */
export function UsageMeter({ used, total, caption }: UsageMeterProps) {
  const theme = useTheme();
  const safeTotal = total > 0 ? total : 1;
  const ratio = Math.min(1, Math.max(0, used / safeTotal));
  const remaining = Math.max(0, total - used);

  return (
    <View style={styles.base}>
      <View style={styles.row}>
        <Body style={{ color: theme.colors.foreground }}>
          {used} of {total} letter extractions used
        </Body>
        {caption === undefined ? null : <Meta>{caption}</Meta>}
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: total, now: used, text: `${remaining} left` }}
        style={[styles.track, { backgroundColor: theme.colors.surfaceMuted }]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${Math.round(ratio * 100)}%`,
              backgroundColor: remaining === 0 ? theme.colors.danger : theme.colors.accent,
            },
          ]}
        />
      </View>
      <Meta>{remaining === 0 ? "No extractions left on this plan." : `${remaining} left`}</Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    gap: spacing.sm,
  },
  fill: {
    borderRadius: radius.pill,
    height: 6,
  },
  row: {
    alignItems: "baseline",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  track: {
    borderRadius: radius.pill,
    height: 6,
    overflow: "hidden",
    width: "100%",
  },
});
