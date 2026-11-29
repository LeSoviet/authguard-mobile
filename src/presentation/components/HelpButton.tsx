import { HelpCircle, X } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Body, Label, Subtitle, Title } from "@/presentation/components/Text";
import { useReducedMotion, useTheme } from "@/presentation/theme/theme";
import { alpha, radius, spacing, touchTarget } from "@/presentation/theme/tokens";

interface Section {
  title: string;
  body: string;
}

const SECTIONS: Section[] = [
  {
    title: "What this app does",
    body: "It tells you whether a therapy session fits the signed authorization, before you run it. The API reads the letter and applies the payer rules. This app asks and shows the answer.",
  },
  {
    title: "The three answers",
    body: "Fits: inside the approved units. With warning: you can run it, but something needs attention. Blocked: do not run it as it is; the reason is listed with a rule code.",
  },
  {
    title: "Setup",
    body: "Reads the synthetic letter once and shows every value with its quote. Confirm what the API could not verify, then approve. The approval is saved on this device.",
  },
  {
    title: "My day",
    body: "Your demo patients, the extraction quota and the sessions you planned or saved.",
  },
  {
    title: "Before the session",
    body: "Checks 60, 90, 120 and 150 minutes against the sessions already saved, and marks the longest one that fits.",
  },
  {
    title: "Find another day",
    body: "Appears when this week's units are used up. It checks the same session next week and can add it to your plan.",
  },
  {
    title: "Close the session",
    body: "Records the supervisor and the signed note, runs the final check, and saves the session only when it is not blocked.",
  },
  {
    title: "Rule codes",
    body: "Every reason carries an R0-R8 code straight from the API, the same one the office sees on the web app.",
  },
];

const DEMO_NOTE =
  "Demo only. Synthetic patients and letters; nothing is a real authorization.";

/** Floating help button that opens a right-side sheet, like the web app's. */
export function HelpButton() {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Help"
        accessibilityHint="Opens a short guide to this app"
        onPress={() => setOpen(true)}
        hitSlop={6}
        style={({ pressed }) => [
          styles.fab,
          {
            bottom: insets.bottom + spacing.lg,
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            shadowColor: theme.colors.shadow,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          },
        ]}
      >
        <HelpCircle size={22} color={theme.colors.foreground} strokeWidth={1.8} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => setOpen(false)}
      >
        <View style={[styles.overlay, { backgroundColor: alpha(theme.colors.shadow, 0.35) }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close help"
            style={styles.backdrop}
            onPress={() => setOpen(false)}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors.background,
                borderLeftColor: theme.colors.border,
                paddingBottom: insets.bottom,
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <View style={styles.headerText}>
                <Label>AuthGuard Field</Label>
                <Title>How this works</Title>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close help"
                onPress={() => setOpen(false)}
                style={[styles.close, { borderColor: theme.colors.border }]}
              >
                <X size={20} color={theme.colors.foreground} strokeWidth={1.8} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.sheetContent}
              showsVerticalScrollIndicator={false}
            >
              {SECTIONS.map((section) => (
                <View key={section.title} style={styles.section}>
                  <Subtitle>{section.title}</Subtitle>
                  <Body>{section.body}</Body>
                </View>
              ))}
              <View
                style={[
                  styles.note,
                  { backgroundColor: theme.colors.surfaceMuted },
                ]}
              >
                <Body style={{ color: theme.colors.textSecondary }}>{DEMO_NOTE}</Body>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  close: {
    alignItems: "center",
    borderRadius: radius.pill,
    borderWidth: 1,
    height: touchTarget,
    justifyContent: "center",
    width: touchTarget,
  },
  fab: {
    alignItems: "center",
    borderRadius: radius.pill,
    borderWidth: 1,
    elevation: 4,
    height: 44,
    justifyContent: "center",
    position: "absolute",
    right: spacing.lg,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    width: 44,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  note: {
    borderRadius: radius.control,
    padding: spacing.md,
  },
  overlay: {
    flex: 1,
    flexDirection: "row",
  },
  section: {
    gap: spacing.xs,
  },
  sheet: {
    borderLeftWidth: 1,
    height: "100%",
    width: "88%",
  },
  sheetContent: {
    gap: spacing.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  sheetHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
});
