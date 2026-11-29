import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View, type ViewStyle } from "react-native";

import { useReducedMotion, useTheme } from "@/presentation/theme/theme";
import { motion, radius, spacing } from "@/presentation/theme/tokens";

interface SkeletonProps {
  height?: number;
  width?: number | `${number}%`;
  style?: ViewStyle;
}

/** Loading placeholder that stops pulsing when the OS asks for reduced motion. */
export function Skeleton({ height = 16, width = "100%", style }: SkeletonProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(0.6);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: motion.considered,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: motion.considered,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reducedMotion]);

  return (
    <Animated.View
      accessibilityLabel="Loading"
      style={[
        styles.base,
        { backgroundColor: theme.colors.surfaceMuted, height, width, opacity },
        style,
      ]}
    />
  );
}

export function SkeletonCard() {
  return (
    <View style={styles.card}>
      <Skeleton height={14} width="40%" />
      <Skeleton height={24} width="70%" />
      <Skeleton height={14} width="90%" />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.control,
  },
  card: {
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
});
