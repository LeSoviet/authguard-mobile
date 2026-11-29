import { ChevronLeft } from "lucide-react-native";
import { useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body, Display, Meta } from "@/presentation/components/Text";
import { useReducedMotion, useTheme } from "@/presentation/theme/theme";
import { spacing, touchTarget } from "@/presentation/theme/tokens";

interface ScreenProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  children: ReactNode;
  /** A short line under the title, e.g. the demo date. */
  eyebrow?: string;
  /** Increment to scroll to the newest content, e.g. after a check returns. */
  scrollToEndToken?: number;
}

/** Every screen: safe area, a title block, and one scroll container. */
export function Screen({
  title,
  subtitle,
  onBack,
  eyebrow,
  children,
  scrollToEndToken,
}: ScreenProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (scrollToEndToken === undefined) {
      return;
    }
    scrollRef.current?.scrollToEnd({ animated: !reducedMotion });
  }, [reducedMotion, scrollToEndToken]);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.huge + 48 },
        ]}
      >
        <View style={styles.header}>
          {onBack === undefined ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              hitSlop={8}
              style={({ pressed }) => [
                styles.back,
                {
                  backgroundColor: pressed ? theme.colors.surfaceMuted : "transparent",
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <ChevronLeft size={22} color={theme.colors.foreground} strokeWidth={1.8} />
            </Pressable>
          )}
          <View style={styles.titleBlock}>
            {eyebrow === undefined ? null : <Meta>{eyebrow}</Meta>}
            <Display accessibilityRole="header">{title}</Display>
            {subtitle === undefined ? null : <Body>{subtitle}</Body>}
          </View>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: spacing.xs,
  },
  back: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    height: touchTarget,
    justifyContent: "center",
    width: touchTarget,
  },
});
